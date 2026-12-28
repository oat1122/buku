"""Benchmark one endpoint: run.py <endpoint> <rows>. Prints JSON; see .claude/skills/blood-bench/SKILL.md."""
import contextlib
import json
import os
import statistics
import subprocess
import sys
import time
import urllib.request
from typing import NamedTuple

import compare
from cases.case import Case
from cases.reads import GENERATED
from servers import BLOOD, FIRST_PORT, PYTHON, WORK, Server

CONNECTIONS, KEEP_ROUNDS, CLOSE_ROUNDS, CLOSE_REQUESTS = 8, 10, 5, 1200
STARTS = {'python': 3, 'blood': 10}


class Endpoint(NamedTuple):
    path: str
    seconds: float  # per round; big bodies need longer rounds to collect enough requests
    reads_per_write: int = 0


ENDPOINTS = {
    'bookmark': Endpoint('/api/bookmarks/{id}', 1.2),
    'bookmarks': Endpoint('/api/bookmarks', 2),
    'range': Endpoint('/api/bookmarks/101/200', 1.2),
    'order-netloc': Endpoint('/api/bookmarks?order=netloc', 2),
    'tags': Endpoint('/api/tags', 1.2),
    'tag': Endpoint('/api/tags/python', 1.2),
    'search': Endpoint('/api/bookmarks/search?keywords=python', 2),
    'search-rare': Endpoint('/api/bookmarks/search?keywords=zeppelin', 2),
    'search-deep': Endpoint('/api/bookmarks/search?keywords=eppeli&deep=true', 2),
    'search-regex': Endpoint('/api/bookmarks/search?keywords=zep%2Belin&regex=true', 2),
    'web-list': Endpoint('/bookmark/', 2),
    'web-tags': Endpoint('/tag/', 2),
    'web-statistic': Endpoint('/statistic/', 2),
    'mixed': Endpoint('/api/bookmarks/{id}', 2, reads_per_write=20),
    'mixed-search': Endpoint('/api/bookmarks/search?keywords=zeppelin', 2, reads_per_write=20),
}


def wait_for_ports():
    """macOS has ~16k ephemeral ports and holds closed ones for 30 s: a run right after another fails with EADDRNOTAVAIL."""
    while subprocess.run(['netstat', '-anp', 'tcp'], capture_output=True, text=True, check=True).stdout.count('TIME_WAIT') > 1000:
        time.sleep(2)


def usage(proc):
    """Resident MB and CPU seconds of a server and its workers."""
    children = subprocess.run(['pgrep', '-P', str(proc.pid)], capture_output=True, text=True, check=False).stdout.split()
    out = subprocess.run(['ps', '-o', 'rss=,cputime=', '-p', ','.join([str(proc.pid), *children])],
                         capture_output=True, text=True, check=True).stdout
    rss = cpu = 0
    for line in out.splitlines():
        kb, clock = line.split()
        minutes, seconds = clock.rsplit(':', 1)
        rss, cpu = rss + int(kb), cpu + sum(int(x) * 60 ** (i + 1) for i, x in enumerate(reversed(minutes.split(':')))) + float(seconds)
    return rss / 1024, cpu


def load(server, mode, endpoint, *, rows, seconds, requests=10**9):
    out = subprocess.run([WORK / 'load', str(server.port), mode, str(CONNECTIONS), str(seconds), str(requests), endpoint.path, str(rows),
                          str(endpoint.reads_per_write)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def rounds(names, count):
    """A-B-C, C-B-A, A-B-C, ... so that drift hits every server equally."""
    for i in range(count):
        yield from names if i % 2 == 0 else reversed(names)


def spread(values):
    return {'median': statistics.median(values), 'min': min(values), 'max': max(values)}


def body_bytes(server, path):
    with urllib.request.urlopen(server.url + path.replace('{id}', '1'), timeout=10) as res:
        return len(res.read())


def has_same_answers(servers, endpoint, rows):
    cases = [*GENERATED, *(Case('GET', endpoint.path.replace('{id}', str(i))) for i in (1, rows // 2, rows))]
    with contextlib.redirect_stdout(sys.stderr):
        return not compare.main(*(server.url for server in servers.values()), cases)


def main(name, rows):
    endpoint, seed = ENDPOINTS[name], WORK / f'seed-{rows}.db'
    servers = {'python': Server('python', PYTHON, port=FIRST_PORT), 'blood': Server('blood', BLOOD, port=FIRST_PORT + 1)}
    wait_for_ports()
    result = {'endpoint': endpoint.path, 'rows': rows, 'reads_per_write': endpoint.reads_per_write,
              'load_average_before': os.getloadavg()[0], 'startup_s': {}, 'keep': {}, 'close': {}}
    for side, server in servers.items():
        result['startup_s'][side] = []
        for _ in range(STARTS[side]):
            result['startup_s'][side].append(round(server.start(seed), 4))
            server.stop()
    try:
        for server in servers.values():
            server.start(seed)
        if not has_same_answers(servers, endpoint, rows):
            raise SystemExit('answers differ, not measuring')
        for server in servers.values():
            load(server, 'keep', endpoint, rows=rows, seconds=1)
        samples = {side: [] for side in servers}
        cpu = dict.fromkeys(servers, 0.0)
        for side in rounds(list(servers), KEEP_ROUNDS):
            before = usage(servers[side].proc)[1]
            samples[side].append(load(servers[side], 'keep', endpoint, rows=rows, seconds=endpoint.seconds))
            cpu[side] += usage(servers[side].proc)[1] - before
        for side, runs in samples.items():
            total = sum(x['ok'] for x in runs)
            result['keep'][side] = {
                **{key: spread([x[key] for x in runs]) for key in ('rps', 'p50_ms', 'p99_ms')},
                'requests': total, 'writes': sum(x['writes'] for x in runs), 'errors': sum(x['errors'] for x in runs),
                'body_bytes': body_bytes(servers[side], endpoint.path),
                'rss_mb': usage(servers[side].proc)[0], 'cpu_us_per_request': cpu[side] / total * 1e6,
                'cores_used': cpu[side] / (KEEP_ROUNDS * endpoint.seconds)}
        samples = {side: [] for side in servers}
        for side in rounds(list(servers), CLOSE_ROUNDS if name == 'bookmark' else 0):
            samples[side].append(load(servers[side], 'close', endpoint, rows=rows, seconds=10, requests=CLOSE_REQUESTS))
        for side, runs in samples.items():
            if runs:
                result['close'][side] = {**{key: spread([x[key] for x in runs]) for key in ('rps', 'p50_ms', 'p99_ms')},
                                         'errors': sum(x['errors'] for x in runs)}
    finally:
        for server in servers.values():
            server.stop()
    result['load_average_after'] = os.getloadavg()[0]
    print(json.dumps(result, indent=1))


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ENDPOINTS:
        sys.exit(f"usage: run.py <{'|'.join(ENDPOINTS)}> <rows>")
    main(sys.argv[1], int(sys.argv[2]))
