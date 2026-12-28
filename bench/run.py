"""Benchmark one endpoint: run.py <bookmark|bookmarks> <rows>. Prints JSON; see .claude/skills/blood-bench/SKILL.md."""
import json
import os
import pathlib
import shutil
import statistics
import subprocess
import sys
import time
import urllib.error
import urllib.request

import compare

BENCH = pathlib.Path(__file__).resolve().parent
WORK = BENCH / 'work'
CONNECTIONS, KEEP_ROUNDS, CLOSE_ROUNDS, CLOSE_REQUESTS = 8, 10, 5, 1200
PORTS = {'python': 5001, 'blood': 5002}
STARTS = {'python': 3, 'blood': 10}
# name -> (path, seconds per round); big bodies need longer rounds to collect enough requests
ENDPOINTS = {'bookmark': ('/api/bookmarks/{id}', 1.2), 'bookmarks': ('/api/bookmarks', 3)}


def wait_for_ports():
    """macOS has ~16k ephemeral ports and holds closed ones for 30 s: a run right after another fails with EADDRNOTAVAIL."""
    while subprocess.run(['netstat', '-anp', 'tcp'], capture_output=True, text=True, check=True).stdout.count('TIME_WAIT') > 1000:
        time.sleep(2)


def start(name, rows):
    port, db, env = PORTS[name], WORK / f'{name}.db', dict(os.environ)
    for suffix in ('', '-wal', '-shm', '-journal'):
        db.with_name(db.name + suffix).unlink(missing_ok=True)
    shutil.copy(WORK / f'seed-{rows}.db', db)
    if name == 'blood':
        cmd = [WORK / 'bukuserver_blood', db, str(port)]
    else:
        env['BUKUSERVER_DB_FILE'] = str(db)
        cmd = [BENCH / '.venv/bin/gunicorn', '-w', '1', '-k', 'gthread', '--threads', os.getenv('GUNICORN_THREADS', '1'),
               '-b', f'127.0.0.1:{port}', 'bukuserver.server:create_app()']
    began = time.perf_counter()
    with open(WORK / f'{name}.log', 'w', encoding='utf-8') as log:
        proc = subprocess.Popen(cmd, env=env, cwd=WORK, stdout=log, stderr=log)
    while time.perf_counter() - began < 15:
        try:
            with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/bookmarks/1', timeout=1):
                return proc, time.perf_counter() - began
        except (urllib.error.URLError, ConnectionError):
            if proc.poll() is not None:
                break
            time.sleep(0.005)
    proc.kill()
    raise RuntimeError(f'{name} did not start, see {WORK / name}.log')


def stop(proc):
    proc.terminate()
    proc.wait(10)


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


def load(name, mode, *, path, rows, seconds, requests=10**9):
    out = subprocess.run([WORK / 'load', str(PORTS[name]), mode, str(CONNECTIONS), str(seconds), str(requests), path, str(rows)],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def rounds(names, count):
    """A-B-C, C-B-A, A-B-C, ... so that drift hits every server equally."""
    for i in range(count):
        yield from names if i % 2 == 0 else reversed(names)


def spread(values):
    return {'median': statistics.median(values), 'min': min(values), 'max': max(values)}


def body_bytes(name, path):
    with urllib.request.urlopen(f'http://127.0.0.1:{PORTS[name]}' + path.replace('{id}', '1'), timeout=10) as res:
        return len(res.read())


def main(endpoint, rows):
    path, seconds = ENDPOINTS[endpoint]
    target = {'path': path, 'rows': rows}
    wait_for_ports()
    result = {'endpoint': path, 'rows': rows, 'load_average_before': os.getloadavg()[0], 'startup_s': {}, 'keep': {}, 'close': {}}
    for name in PORTS:
        result['startup_s'][name] = []
        for _ in range(STARTS[name]):
            proc, took = start(name, rows)
            result['startup_s'][name].append(round(took, 4))
            stop(proc)
    servers = {}
    try:
        for name in PORTS:
            servers[name] = start(name, rows)[0]
        if compare.main(*(f'http://127.0.0.1:{port}' for port in PORTS.values())):
            raise SystemExit('answers differ, not measuring')
        for name in PORTS:
            load(name, 'keep', **target, seconds=1)
        samples = {name: [] for name in PORTS}
        cpu = dict.fromkeys(PORTS, 0.0)
        for name in rounds(list(PORTS), KEEP_ROUNDS):
            before = usage(servers[name])[1]
            samples[name].append(load(name, 'keep', **target, seconds=seconds))
            cpu[name] += usage(servers[name])[1] - before
        for name, runs in samples.items():
            total = sum(x['ok'] for x in runs)
            result['keep'][name] = {
                **{key: spread([x[key] for x in runs]) for key in ('rps', 'p50_ms', 'p99_ms')},
                'requests': total, 'errors': sum(x['errors'] for x in runs), 'body_bytes': body_bytes(name, path),
                'rss_mb': usage(servers[name])[0], 'cpu_us_per_request': cpu[name] / total * 1e6,
                'cores_used': cpu[name] / (KEEP_ROUNDS * seconds)}
        samples = {name: [] for name in PORTS}
        for name in rounds(list(PORTS), CLOSE_ROUNDS if endpoint == 'bookmark' else 0):
            samples[name].append(load(name, 'close', **target, seconds=10, requests=CLOSE_REQUESTS))
        for name, runs in samples.items():
            if runs:
                result['close'][name] = {**{key: spread([x[key] for x in runs]) for key in ('rps', 'p50_ms', 'p99_ms')},
                                         'errors': sum(x['errors'] for x in runs)}
    finally:
        for proc in servers.values():
            stop(proc)
    result['load_average_after'] = os.getloadavg()[0]
    print(json.dumps(result, indent=1))


if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]))
