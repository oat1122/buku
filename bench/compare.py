"""Compare the ported endpoints: compare.py <reference base URL> <candidate base URL>. Exit 1 on any mismatch."""
import json
import sys
import urllib.error
import urllib.request

PATHS = [f'/{i}' for i in range(1, 201)]
PATHS += ['/1000', '/0', '/1001', '/999999999', '/-1', '/abc', '/1a', '/1.5', '/%31', '/1/', '/1?x=2',
          '/9223372036854775807', '/99999999999999999999']
PATHS += ['', '?', '?x=1', '?reorder=1', '/', '?order=id']

# Accepted differences: path -> (reference status, candidate status)
KNOWN = {'/99999999999999999999': (500, 404),  # buku lets sqlite3 raise OverflowError
         '?order=id': (200, 501)}  # ordering is not ported


def fetch(base, path):
    try:
        with urllib.request.urlopen(f'{base}/api/bookmarks{path}', timeout=5) as res:
            status, raw = res.status, res.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    try:
        return status, json.loads(raw)
    except ValueError:
        return status, '<not JSON>'


def same(path, want, got):
    if path in KNOWN:
        return (want[0], got[0]) == KNOWN[path]
    if want[1] == '<not JSON>':  # Flask answers unknown routes with an HTML page: compare the status only
        return want[0] == got[0]
    return want == got


def main(reference, candidate):
    mismatches = 0
    for path in PATHS:
        want, got = fetch(reference, path), fetch(candidate, path)
        if not same(path, want, got):
            mismatches += 1
            print(f'DIFF {path}\n  reference: {str(want)[:300]}\n  candidate: {str(got)[:300]}')
    print(f'{len(PATHS) - mismatches}/{len(PATHS)} matching, {len(KNOWN)} of them a known difference')
    return bool(mismatches)


if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:]))
