"""Cases that read pages from page_server.py."""
from cases.case import Case, Group, get, send, send_form, send_json
from cases.pages import PAGES, PORT

HOST = f'http://127.0.0.1:{PORT}'
_NAMED = f'http://pages.localhost:{PORT}'
_FETCH, _HANDLE, _BOOKMARKS = '/api/fetch_data', '/api/network_handle', '/api/bookmarks'
_ALL = get(_BOOKMARKS, order='id')
_BY_IP = {'BUKUSERVER_FETCH_BY_IP': 'true'}
_REJECTED = ['chrome://bookmarks/', 'about:newtab', 'apt:x', 'file:///tmp/x', 'place:x', 'vivaldi://x', 'javascript:void(0)',
             'data:,text.with.dots', 'nodots', 'http://[',
             'http://⁈', 'http://.example.com', 'http://example.com.', 'http://example.com.:80', ' ', '//']


def _fetch(url, *, to=_FETCH):
    return send_form('POST', to, {'url': url})


PAGE_DATA = Group([
    *(_fetch(HOST + path) for path in PAGES),
    *(_fetch(HOST + path, to=_HANDLE) for path in ('/full', '/file.pdf', '/404', '/no-title', '/301', '/unknown-charset')),
    *(_fetch(url, to=to) for to in (_FETCH, _HANDLE) for url in _REJECTED),
    _fetch('http://127.0.0.1:1/'), _fetch(f'127.0.0.1:{PORT}/full'), _fetch(f'//127.0.0.1:{PORT}/full'), _fetch(f'{HOST}/full#part'),
    _fetch(f'{HOST}/full?a=b c&d=é'),
    _fetch(HOST), _fetch(f'http://user:pass@127.0.0.1:{PORT}/full'), _fetch(f'HTTP://127.0.0.1:{PORT}/full'),
    _fetch(f'{HOST}/nothing-here'),
    *(send_form('POST', to, fields) for to in (_FETCH, _HANDLE) for fields in ({}, {'url': ''}, {'link': 'x'})),
    send_json('POST', _FETCH, {'url': f'{HOST}/full'}), Case('POST', f'{_FETCH}?url={HOST}/full'),
], seed='pages', env=_BY_IP)

NAMES_ONLY = Group([
    _fetch(f'{HOST}/full'), _fetch(f'{HOST}/full', to=_HANDLE), _fetch(f'{_NAMED}/full'), _fetch('http://1.2'),
    _fetch('http://127.0.0.1.'),
    send_json('POST', _BOOKMARKS, {'url': f'{HOST}/second', 'fetch': True}),
    send_json('POST', _BOOKMARKS, {'url': f'{_NAMED}/second', 'fetch': True}),
    send_json('PUT', f'{_BOOKMARKS}/1', {'url': f'{HOST}/plain?1'}), send_json('PUT', f'{_BOOKMARKS}/1', {'fetch': True}),
    send('POST', f'{_BOOKMARKS}/2/refresh'), _ALL,
], seed='pages')


def _create(path, **fields):
    return send_json('POST', _BOOKMARKS, {'url': HOST + path, 'fetch': True, **fields})


def _edit(index, **fields):
    return send_json('PUT', f'{_BOOKMARKS}/{index}', fields)


STORED = Group([
    _create('/full'), _create('/full'), _create('/full?titled', title='Mine'),
    _create('/full?described', description='Mine', tags=['mine', 'ONE']),
    _create('/full?blank', title='', description='', tags=[]), _create('/no-title?new'), _create('/404?new'), _create('/301?new'),
    _create('/file.pdf?new'),
    _create('/keywords-messy'), _create('/keywords-sentence'), _create('/entities'), _create('/unknown-charset'),
    _create('/full?off', fetch=False),
    send_json('POST', _BOOKMARKS, {'url': 'http://127.0.0.1:1/', 'fetch': True}),
    send_json('POST', _BOOKMARKS, {'url': 'nodots', 'fetch': True}),
    send_json('POST', _BOOKMARKS, {'url': 5, 'fetch': True}), _create('/full?string', fetch='true'), _ALL,
    _edit(1, url=f'{HOST}/second'), _edit(1, url=f'{HOST}/second?titled', title='Mine'),
    _edit(1, url=f'{HOST}/second?described', description='Mine', tags=['new']),
    _edit(2, url=f'{HOST}/no-title?edited'), _edit(2, url=f'{HOST}/404?edited'), _edit(2, url=f'{HOST}/file.pdf?edited'),
    _edit(2, url=f'{HOST}/unknown-charset?edited'), _edit(2, url='http://127.0.0.1:1/?edited'),
    _edit(3, url=f'{HOST}/full'), _ALL,
    _edit(3, fetch=True), _edit(3, fetch=True, title='Mine'), _edit(3, fetch=True, tags=['only']), _edit(4, fetch=True),
    _edit(6, fetch=True), _ALL,
    send_json('PUT', f'{_BOOKMARKS}/1/2', {'1': {'url': f'{HOST}/plain?range'}, '2': {'fetch': True}}), _ALL,
], seed='pages', env=_BY_IP)

REFRESH = Group([
    *(send('POST', f'{_BOOKMARKS}/{index}/refresh') for index in (1, 2, 3, 4, 5, 6, 7, 8, 0, 999)), _ALL,
    send('POST', f'{_BOOKMARKS}/refresh'), _ALL,
    *(send_form('POST', f'{_BOOKMARKS}/{target}', {'threads': threads}) for target in ('refresh', '1/refresh') for threads in ('1', '2',
                                                                                                                               '100', 'x',
                                                                                                                               '', '0',
                                                                                                                               '-1')),
    send_json('POST', f'{_BOOKMARKS}/refresh', {'threads': 1}), _ALL,
], seed='pages', env=_BY_IP)

REFRESH_EMPTY = Group([send('POST', f'{_BOOKMARKS}/refresh'), send('POST', f'{_BOOKMARKS}/1/refresh'),
                       send('POST', f'{_BOOKMARKS}/0/refresh')], seed='empty')
