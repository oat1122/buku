"""Mixes reads, searches and writes on the Blood server for minutes and watches its memory: soak.py [minutes] [rows]."""
import json
import subprocess
import sys
import time
from collections import Counter

from run import ENDPOINTS, load, usage, wait_for_ports
from servers import BLOOD, FIRST_PORT, WORK, Server

ROUND_SECONDS = 5
NAMES = ('mixed', 'mixed-search', 'bookmarks', 'tags', 'search-regex', 'order-netloc')


def main(minutes, rows):
    wait_for_ports()
    server, totals, memory = Server('soak', BLOOD, port=FIRST_PORT + 4), Counter(), []
    server.start(WORK / f'seed-{rows}.db')
    try:
        until = time.monotonic() + minutes * 60
        while time.monotonic() < until:
            for name in NAMES:
                done = load(server, 'keep', ENDPOINTS[name], rows=rows, seconds=ROUND_SECONDS)
                totals.update({key: done[key] for key in ('ok', 'writes', 'errors')})
            memory.append(round(usage(server.proc)[0], 1))
        died = server.has_died()
    finally:
        server.stop()
    check = subprocess.run(['sqlite3', str(server.db), 'PRAGMA integrity_check'], capture_output=True, text=True, check=True)
    problem = check.stdout.strip()
    print(json.dumps({**totals, 'died': died, 'integrity_check': problem, 'rss_mb_each_cycle': memory,
                      'log': server.log.read_text(encoding='utf-8')[-300:]}, indent=1))


if __name__ == '__main__':
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 1, int(sys.argv[2]) if len(sys.argv) > 2 else 1000)
