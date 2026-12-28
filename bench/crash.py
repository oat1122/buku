"""Kills the Blood server with SIGKILL while it writes, then has the real sqlite3 check the file.

crash.py [rounds]. Every write the server confirmed must still be there afterwards.
"""
import json
import random
import signal
import sqlite3
import sys
import threading
import time
import urllib.request
from collections import Counter

from servers import BLOOD, FIRST_PORT, WORK, Server

WRITERS = 4


def _send(server, method, path, value):
    req = urllib.request.Request(server.url + path, json.dumps(value).encode(), {'Content-Type': 'application/json'}, method=method)
    with urllib.request.urlopen(req, timeout=5) as res:
        return json.load(res)


def _write_until_killed(server, name, confirmed):
    """Adds bookmarks and renames each one once; `confirmed` maps an address to the last title the server confirmed."""
    for i in range(10**9):
        url = f'https://crash.test/{name}/{i}'
        try:
            added = _send(server, 'POST', '/api/bookmarks', {'url': url, 'title': 'first', 'tags': [name]})
            confirmed[url] = {'first', 'second'}
            _send(server, 'PUT', f"/api/bookmarks/{added['index']}", {'title': 'second'})
            confirmed[url] = {'second'}
        except OSError:
            return


def _check(db, confirmed):
    """What is wrong with the file, as text; empty when nothing is."""
    conn = sqlite3.connect(db)
    try:
        problems = [row[0] for row in conn.execute('PRAGMA integrity_check') if row[0] != 'ok']
        titles = dict(conn.execute("SELECT url, metadata FROM bookmarks WHERE url LIKE 'https://crash.test/%'"))
    finally:
        conn.close()
    problems += [f'{url}: {titles.get(url)!r} instead of {" or ".join(sorted(allowed))}'
                 for url, allowed in confirmed.items() if titles.get(url) not in allowed]
    return problems


def main(rounds):
    server, totals, broken = Server('crash', BLOOD, port=FIRST_PORT + 2), Counter(), []
    server.start(WORK / 'seed-1000.db')
    confirmed = {}
    try:
        for i in range(rounds):
            found = [{} for _ in range(WRITERS)]
            threads = [threading.Thread(target=_write_until_killed, args=(server, f'{i}-{n}', part)) for n, part in enumerate(found)]
            for thread in threads:
                thread.start()
            time.sleep(random.uniform(0.05, 0.8))
            server.proc.send_signal(signal.SIGKILL)
            server.proc.wait()
            for thread in threads:
                thread.join()
            for part in found:
                confirmed.update(part)
            problems = _check(server.db, confirmed)
            broken += [f'round {i}: {problem}' for problem in problems]
            totals.update(rounds=1, confirmed=sum(map(len, found)))
            server.restart()
    finally:
        server.stop()
    print(json.dumps({**totals, 'problems': len(broken), 'first_problems': broken[:5]}, indent=1, ensure_ascii=False))
    return bool(broken)


if __name__ == '__main__':
    sys.exit(main(int(sys.argv[1]) if len(sys.argv) > 1 else 30))
