"""Routes outside the bookmark and tag data: redirects, unknown paths, wrong methods, database switching."""
from cases.case import Case, Group, get, send, send_form, send_json

_DB = '/api/current_db'

BOOKMARKLET = Group([
    get('/bookmarklet', url='http://slashdot.org'), get('/bookmarklet', url='http://example.com/', title='ignored', popup='True'),
    get('/bookmarklet', url='HTTP://EXAMPLE.com/'), get('/bookmarklet', url='https://ภาษาไทย.example/หน้า/๑๒๓'),
    get('/bookmarklet', url='https://new.test/'), get('/bookmarklet', url='https://new.test/?a=1&b=2#c', title='New & "quoted"',
                                                      description="it's\nnew"),
    get('/bookmarklet', url='https://new.test/', title='ภาษาไทย 🚀', description='a+b c/d;e:f@g~h!i*j(k)', tags='a,b c', fetch='on'),
    get('/bookmarklet', url='https://new.test/', title='', tags='', fetch=''), get('/bookmarklet', url='https://new.test/', unknown='x'),
    get('/bookmarklet', url=['https://a.test/', 'https://b.test/']), get('/bookmarklet', url=''), get('/bookmarklet'),
    get('/bookmarklet', title='only'),
    Case('GET', '/bookmarklet?url=https%3A%2F%2Fnew.test%2F&title=a+b%2Bc%20d'), Case('GET', '/bookmarklet?url=%FF'),
    Case('GET', '/bookmarklet/?url=x'),
    send_form('POST', '/bookmarklet', {'url': 'x'}),
])

# From test_api_not_allowed in tests/test_server.py
_NOT_ALLOWED = [('/api/tags', 'POST PUT DELETE'), ('/api/tags/test', 'POST PATCH'), ('/api/bookmarks', 'PUT PATCH'),
                ('/api/bookmarks/1', 'POST PATCH'),
                ('/api/bookmarks/refresh', 'GET PUT DELETE'), ('/api/bookmarks/1/refresh', 'GET PUT DELETE'),
                ('/api/bookmarks/1/2', 'POST'),
                ('/api/bookmarks/reorder', 'GET PUT DELETE'), ('/api/bookmarks/search', 'POST PUT'),
                ('/api/bookmarks/1/tiny', 'POST PUT DELETE'),
                ('/api/fetch_data', 'GET PUT'), ('/api/network_handle', 'GET DELETE'), ('/bookmarklet', 'PUT DELETE')]

ROUTES = Group([
    *(send(method, path) for path, methods in _NOT_ALLOWED for method in methods.split()),
    *(get(f'/api/bookmarks/{i}/tiny') for i in (1, 0, 999, 'x', 10**20)),
    *(get(path) for path in ('/api', '/api/', '/api/nothing', '/api/bookmark', '/api/bookmarks/1/2/3', '/api/bookmarks/refresh/1',
                             '/API/tags', '//api/tags',
                             '/api//tags', '/api/./tags', '/api/x/../tags', '/nothing', '/favicon.ico', _DB)),
    Case('GET', '/api/%74ags'), Case('GET', '/api/bookmarks%2F1'), Case('GET', '/api/bookmarks/%E0%B9%91'),
    Case('GET', '/api/bookmarks/1%20'),
    Case('GET', '/api/bookmarks/+1'), Case('GET', '/api/bookmarks/0x1'), Case('GET', '/api/bookmarks/1_0'),
    send_json('POST', '/api/nothing', {}), send_form('POST', _DB, {'name': 'other'}),
    *(send('HEAD', path) for path in ('/api/tags', '/api/bookmarks/1', '/api/bookmarks/999', '/nothing', '/api/bookmarks/refresh')),
    *(send('OPTIONS', path) for path in ('/api/tags', '/api/bookmarks/1', '/nothing')),
    get('/apidocs/'), get('/apispec_1.json'),
])

_SWITCH = [
    get(_DB), send_form('POST', _DB), send_form('POST', _DB, {'name': ''}), send_form('POST', _DB, {'name': 'a/b'}),
    send_form('POST', _DB, {'name': '../other'}),
    send_form('POST', _DB, {'name': '/tmp'}), send_json('POST', _DB, {'name': 'other'}), send_form('POST', _DB, {'name': 'other'}),
    get(_DB), get('/api/bookmarks'),
    send_json('PUT', '/api/bookmarks/1', {'title': 'Edited in the other database'}), send_form('POST', _DB, {'name': 'other.db'}),
    send_form('POST', _DB, {'name': 'bookmarks'}), get(_DB), get('/api/tags'), send_form('POST', _DB, {'name': 'missing'}), get(_DB),
    get('/api/bookmarks'),
    send_form('POST', _DB, {'name': 'ฐานข้อมูล'}), get(_DB), send_form('POST', _DB, {'name': 'bookmarks'}), get('/api/bookmarks/1'),
]

SWITCH_EXISTING = Group(_SWITCH, env={'BUKUSERVER_DB_FILE_SWITCH': 'same-dir-existing'}, other_seed='gaps')
SWITCH_ANY = Group(_SWITCH, env={'BUKUSERVER_DB_FILE_SWITCH': 'same-dir'}, other_seed='gaps')
