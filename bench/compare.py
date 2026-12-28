"""Compare a server with the Python reference: compare.py [--candidate COMMAND | --self-check] [group ...]. Exit 1 on any mismatch."""
import argparse
import http.client
import json
import sqlite3
import sys
import time
from typing import NamedTuple

import page_server
import seed_db
from cases import GROUPS
from cases.known import known_difference
from cases.reads import GENERATED
from cases.rows import SEEDS
from servers import BLOOD, FIRST_PORT, PYTHON, RUN, Server

GENERATED_COUNT = 1000
SHOWN = 400  # characters of each answer in a report


class Answer(NamedTuple):
    status: int
    body: str  # JSON with sorted keys, so that 1 and true stay different
    location: str = ''


def ask(url, case, timeout=60):
    """Sends one request on its own connection; status 0 means no answer."""
    headers = {'Connection': 'close', **({'Content-Type': case.content_type} if case.content_type else {})}
    conn = http.client.HTTPConnection(url.split('//')[1], timeout=timeout)
    try:
        conn.request(case.method, case.path, body=case.body, headers=headers)
        res = conn.getresponse()
        raw, location = res.read(), res.getheader('Location', '')
    except (OSError, http.client.HTTPException) as e:
        return Answer(0, f'<no answer: {type(e).__name__}>')
    finally:
        conn.close()
    try:
        body = json.dumps(json.loads(raw), sort_keys=True, ensure_ascii=False)
    except ValueError:
        body = '<not JSON>'
    return Answer(res.status, body, location.replace(url, ''))


def judge(want, got, known=None):
    """'same', 'known' or 'different'."""
    if want.status == 0:
        return 'different'
    if want.status == got.status and want.location == got.location and want.body in (got.body,
                                                                                     '<not JSON>'):  # Flask's error pages are HTML
        return 'same'
    return 'known' if known and want.status in known.references and got.status == known.candidate else 'different'


def show(title, want, got):
    print(f'DIFF {title}\n  reference: {str(want)[:SHOWN]}\n  candidate: {str(got)[:SHOWN]}')


def main(reference, candidate, cases=GENERATED):
    """Compares two running servers; returns True when they differ."""
    counts = dict.fromkeys(('same', 'known', 'different'), 0)
    for case in cases:
        want, got = ask(reference, case), ask(candidate, case)
        verdict = judge(want, got, known_difference('generated', case))
        counts[verdict] += 1
        if verdict == 'different':
            show(case.label, want, got)
    print(f"{counts['same'] + counts['known']}/{len(cases)} matching, {counts['known']} of them a known difference")
    return bool(counts['different'])


def make_seed(name):
    target = RUN / f'cases-{name}.db'
    if name == 'generated':
        seed_db.create(target, seed_db.rows(GENERATED_COUNT))
    else:
        rows = SEEDS[name]
        seed_db.create(target, (row if isinstance(row[0], int) else (i, *row) for i, row in enumerate(rows, start=1)))
    return target


def table(db):
    """What is on disk, seen by another process as the CLI would."""
    conn = sqlite3.connect(db)
    conn.text_factory = lambda raw: raw.decode('utf-8', 'surrogateescape')
    try:
        problem = conn.execute('PRAGMA integrity_check').fetchone()[0]
        return conn.execute('SELECT * FROM bookmarks ORDER BY id').fetchall() if problem == 'ok' else [('integrity_check', problem)]
    finally:
        conn.close()


def compare_tables(want, got):
    """Prints the first rows that differ."""
    if got == want:
        return True
    differing = [(a, b) for a, b in zip(want, got) if a != b]
    print(f'DIFF table afterwards: {len(want)} rows expected, {len(got)} found, {len(differing)} differ')
    for a, b in differing[:3]:
        print(f'  expected: {str(a)[:SHOWN]}\n  candidate: {str(b)[:SHOWN]}')
    return False


def ask_server(server, case):
    """Like ask(), without the server's own folder in the answer, and restarts a server that died."""
    answer = ask(server.url, case)
    if answer.status == 0:
        time.sleep(0.2)
        if server.has_died():
            server.restart()
            return Answer(0, '<the server died>')
    return answer._replace(body=answer.body.replace(str(server.db.parent), '<folder>'))


def run_group(name, servers, *, log=None):
    """Returns the number of unexpected differences; writes every reference answer to `log`."""
    group, counts, reasons = GROUPS[name], dict.fromkeys(('same', 'known', 'different'), 0), set()
    seed = make_seed(group.seed)
    try:
        for server in servers:
            server.start(seed, group.env)
            if group.other_seed:
                seed_db.create(server.db.with_name('other.db'), SEEDS[group.other_seed])
        for case in group.cases:
            known = known_difference(name, case)
            began = time.perf_counter()
            want = ask_server(servers[0], case)
            if log:
                log.write(f'[{name}] {case.label} {case.body or ""}\n  {time.perf_counter() - began:.3f} s {want}\n')
            got = ask_server(servers[1], case)
            verdict = judge(want, got, known)
            counts[verdict] += 1
            if verdict == 'different':
                body = f' {case.body[:120]!r}' if case.body else ''
                show(f'[{name}] {case.label[:200]}{body}', want, got)
            elif verdict == 'known':
                reasons.add(known.reason)
        want, got = (table(server.db) for server in servers)
        if group.candidate_rows and counts['known']:
            want = {'empty': [], 'seed': table(seed)}[group.candidate_rows]
        same_table = compare_tables(want, got)
    finally:
        for server in servers:
            server.stop()
    print(f"{name}: {counts['same']}/{len(group.cases)} same, {counts['known']} known, {counts['different']} different, "
          f"table {'ok' if same_table else 'DIFFERENT'}{''.join(f' ({reason})' for reason in sorted(reasons))}", flush=True)
    return counts['different'] + (not same_table)


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('groups', nargs='*', help=f"all when missing: {' '.join(GROUPS)}")
    parser.add_argument('--candidate', default=BLOOD, metavar='COMMAND',
                        help='server command with {port}; the database and settings arrive as BUKUSERVER_* variables')
    parser.add_argument('--self-check', dest='candidate', action='store_const', const=PYTHON, help='compare Python with itself')
    parser.add_argument('--log', type=argparse.FileType('w', encoding='utf-8', errors='backslashreplace'), metavar='FILE',
                        help='write every request with the answer of the reference')
    args = parser.parse_args()
    unknown = [name for name in args.groups if name not in GROUPS]
    if unknown:
        parser.error(f"unknown groups: {' '.join(unknown)}")
    return args


def run():
    args = parse_args()
    RUN.mkdir(parents=True, exist_ok=True)
    servers = [Server('reference', PYTHON, port=FIRST_PORT), Server('candidate', args.candidate, port=FIRST_PORT + 1)]
    site = page_server.start()
    try:
        failed = [name for name in args.groups or GROUPS if run_group(name, servers, log=args.log)]
    finally:
        site.shutdown()
    print(f"FAILED: {' '.join(failed)}" if failed else 'all groups match')
    return bool(failed)


if __name__ == '__main__':
    sys.exit(run())
