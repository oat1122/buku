"""buku and the Blood server write to one database at the same time: shared.py [seconds].

Runs in bench/.venv, which has buku. Each side must see what the other just wrote, and nothing may get lost.
"""
import json
import sqlite3
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

from servers import BLOOD, FIRST_PORT, WORK, Server

import buku


def _ask(server, method, path, value=None):
    body = value and json.dumps(value).encode()
    req = urllib.request.Request(server.url + path, body, {'Content-Type': 'application/json'}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        return {'status': e.code}


def _use_server(server, until, notes):
    """Two writers of its own keep the server busy."""
    i = 0
    while time.monotonic() < until:
        i += 1
        url = f'https://server.test/{threading.get_ident()}/{i}'
        if _ask(server, 'POST', '/api/bookmarks', {'url': url, 'title': 'x', 'tags': ['server']})['status']:
            notes['server_refused'].append(url)
        else:
            notes['written'].append(url)


def _use_buku(server, until, notes):
    db = buku.BukuDb(dbfile=str(server.db))
    i = 0
    while time.monotonic() < until:
        i += 1
        url, word = f'https://buku.test/{i}', f'marker{i}x'
        try:
            index = db.add_rec(url, title_in=word, tags_in=',buku,', fetch=False)
        except sqlite3.OperationalError as e:
            notes['buku_locked'].append(str(e))
            continue
        if index is None:
            notes['buku_refused'].append(url)
            continue
        notes['written'].append(url)
        if _ask(server, 'GET', f'/api/bookmarks/{index}').get('url') != url:
            notes['stale'].append(f'id {index}')
        found = _ask(server, 'GET', f'/api/bookmarks/search?keywords={word}').get('bookmarks', [])
        if [x['url'] for x in found] != [url]:
            notes['stale'].append(word)
        if i % 5 == 0 and not (db.update_rec(index, tags_in='+,changed,') and
                               'changed' in _ask(server, 'GET', f'/api/bookmarks/{index}').get('tags', [])):
            notes['stale'].append(f'tags of {index}')
        time.sleep(0.01)
    db.close()


def main(seconds):
    server = Server('shared', BLOOD, port=FIRST_PORT + 3)
    server.start(WORK / 'seed-1000.db')
    notes = {key: [] for key in ('written', 'stale', 'server_refused', 'buku_refused', 'buku_locked')}
    try:
        until = time.monotonic() + seconds
        threads = [threading.Thread(target=target, args=(server, until, notes)) for target in (_use_server, _use_server, _use_buku)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        served = {x['url'] for x in _ask(server, 'GET', '/api/bookmarks')['bookmarks']}
    finally:
        server.stop()
    conn = sqlite3.connect(server.db)
    stored = {row[0] for row in conn.execute('SELECT url FROM bookmarks')}
    print(json.dumps({**{key: len(value) for key, value in notes.items()},
                      'written_by_buku': sum(url.startswith('https://buku.test') for url in notes['written']),
                      'lost': len(set(notes['written']) - stored), 'served_equals_stored': served == stored,
                      'integrity_check': conn.execute('PRAGMA integrity_check').fetchone()[0],
                      'first_notes': [x for key in notes if key != 'written' for x in notes[key][:3]]}, indent=1, ensure_ascii=False))
    conn.close()


if __name__ == '__main__':
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 15)
