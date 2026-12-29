"""Measures how long an open page waits to hear about a change: live.py [listeners]."""
import http.client
import json
import statistics
import subprocess
import sys
import threading
import time

from run import usage
from servers import BENCH, BLOOD, FIRST_PORT, WORK, Server

EDITS = 20
PATIENCE = 2
BUKU_EDIT = ('import sys, buku; db = buku.BukuDb(dbfile=sys.argv[1]); assert db.update_rec(7, title_in=sys.argv[2]); '
             'print("committed"); db.close()')


def listen(server, heard):
    stream = http.client.HTTPConnection('127.0.0.1', server.port)
    stream.request('GET', '/app/changes')
    answer = stream.getresponse()
    while line := answer.readline():
        if line.startswith(b'event'):
            heard.append(time.monotonic())


def edit_by_api(server, number):
    client = http.client.HTTPConnection('127.0.0.1', server.port)
    client.request('PUT', '/api/bookmarks/5', json.dumps({'title': f'api {number}'}), {'Content-Type': 'application/json'})
    assert client.getresponse().status == 200
    return time.monotonic()


def edit_by_buku(server, number):
    command = [str(BENCH / '.venv/bin/python'), '-c', BUKU_EDIT, str(server.db), f'buku {number}']
    with subprocess.Popen(command, cwd=BENCH.parent, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, text=True) as buku:
        while buku.stdout.readline().strip() != 'committed':
            assert buku.poll() is None, 'buku failed'
        return time.monotonic()


def measure(server, listeners, edit, edits):
    """Milliseconds between the end of an edit and the last listener's event."""
    waits, missed = [], 0
    for number in range(edits):
        for heard in listeners:
            heard.clear()
        done = edit(server, number)
        until = done + PATIENCE
        while time.monotonic() < until and not all(listeners):
            time.sleep(0.002)
        missed += sum(not heard for heard in listeners)
        waits.append(max(0, max((heard[0] for heard in listeners if heard), default=until) - done) * 1000)
        # Not in step with the ticks of the server.
        time.sleep(0.2 + number % 7 * 0.013)
    return {'edits': edits, 'missed': missed, 'median_ms': round(statistics.median(waits)), 'max_ms': round(max(waits))}


def main(count):
    server, listeners = Server('live', BLOOD, port=FIRST_PORT + 5), [[] for _ in range(count)]
    server.start(WORK / 'seed-10000.db')
    try:
        for heard in listeners:
            threading.Thread(target=listen, args=(server, heard), daemon=True).start()
        time.sleep(1)
        result = {'listeners': count, 'greeted': sum(map(bool, listeners)),
                  'api': measure(server, listeners, edit_by_api, EDITS), 'buku': measure(server, listeners, edit_by_buku, EDITS // 2),
                  'rss_mb': round(usage(server.proc)[0], 1), 'died': server.has_died()}
    finally:
        server.stop()
    print(json.dumps(result, indent=1))


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
