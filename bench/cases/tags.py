"""Tag reads and writes."""
from cases.case import Case, Group, get, send, send_json, send_raw

_NAMES = ['test', 'TEST', ' test ', 'tes', 'te', 'news', 'ไทย', 'ภาษา ไทย', 'mixed case', '🚀', 'emoji', 'c++', 'c#', '.net', '100%', 'a_b',
          'a%b', 'axb',
          'back`tick', '<i>', 'a&b', '"q"', 'straße', 'STRASSE', 'i̇stanbul', 'İstanbul', 'null title', 'immutable', 'missing', 'a tag',
          'jaźń', 'JAŹŃ',
          'tag1,tag2', ',', ' ', 'foo', 'foo bar', '%', '_']

READS = Group([
    get('/api/tags'),
    Case('GET', '/api/tags/'),
    Case('GET', '/api/tags?limit=1'),
    *(get(f'/api/tags/{name.replace("%", "%25")}') for name in _NAMES),
    Case('GET', '/api/tags/%23test'),
    Case('GET', '/api/tags/a%2Fb'),
    Case('GET', '/api/tags/test/'),
    Case('GET', '/api/tags/%FF'),
    Case('GET', '/api/tags/%0Atest'),
    Case('GET', '/api/tags/test%0A'),
])

_ALL = get('/api/bookmarks')

WRITES = Group([
    # Validation, from test_api_tag in tests/test_server.py
    send_json('PUT', '/api/tags/test', {'tags': 'string'}),
    *(send_json('PUT', '/api/tags/test', body) for body in ({}, {'tags': None}, {'tags': ''}, {'tags': []}, {'tags': {}}, {'tags': 5},
                                                            {'tags': True},
                                                         {'tags': {'a': 1}}, None, {'other': 1})),
    send_json('PUT', '/api/tags/test', {'tags': ['ok', '', None]}),
    send_json('PUT', '/api/tags/test', {'tags': ['one,two', 3]}),
    send_json('PUT', '/api/tags/test', {'tags': [' ', '\t', ',', ' a']}),
    send_json('PUT', '/api/tags/test', {'tags': [['nested'], {'a': 1}, False, 1.5]}),
    send_json('PUT', '/api/tags/test', ['test']),
    send_json('PUT', '/api/tags/test', 'text'),
    send_json('PUT', '/api/tags/test', 7),
    send_raw('PUT', '/api/tags/test', b'{"tags": ["a"', 'application/json'),
    send_raw('PUT', '/api/tags/test', b'', 'application/json'),
    send_raw('PUT', '/api/tags/test', b'{"tags": ["a"]}', 'text/plain'),
    send_raw('PUT', '/api/tags/test', b'tags=a', 'application/x-www-form-urlencoded'),
    send('PUT', '/api/tags/test'),
    send_json('PUT', '/api/tags/tag1,tag2', {'tags': ['tag2']}),
    send_json('PUT', '/api/tags/missing', {'tags': ['tag2']}),
    send_json('PUT', '/api/tags/missing', {'tags': []}),
    send('DELETE', '/api/tags/missing'),
    send('DELETE', '/api/tags/tag1,tag2'),
    # Changes
    send_json('PUT', '/api/tags/test', {'tags': ['test']}),
    send_json('PUT', '/api/tags/TEST', {'tags': [' Test ']}),
    send_json('PUT', '/api/tags/test', {'tags': ['tag3', 'TAG 4']}),
    get('/api/tags'), _ALL,
    send_json('PUT', '/api/tags/tag 4', {'tags': ['tag5', 'est']}),
    send_json('PUT', '/api/tags/est', {'tags': ['est', 'extra']}),
    send_json('PUT', '/api/tags/a_b', {'tags': ['under_score']}),
    send_json('PUT', '/api/tags/100%25', {'tags': ['full%']}),
    send_json('PUT', '/api/tags/back`tick', {'tags': ['tick`back']}),
    send_json('PUT', '/api/tags/ไทย', {'tags': ['ประเทศไทย', 'THAI']}),
    send_json('PUT', '/api/tags/C++', {'tags': ['CPP']}),
    send_json('PUT', '/api/tags/🚀', {'tags': ['Ünïcödé', '🛸']}),
    _ALL,
    send('DELETE', '/api/tags/tag3'),
    send('DELETE', '/api/tags/tag3'),
    send('DELETE', '/api/tags/TAG5'),
    send('DELETE', '/api/tags/foo'),
    send('DELETE', '/api/tags/foo%20bar'),
    send('DELETE', '/api/tags/THAI'),
    send('DELETE', '/api/tags/under_score'),
    get('/api/tags'), _ALL,
    # Names that end in a dot or a space
    send_json('PUT', '/api/tags/news', {'tags': ['etc.', '..']}),
    get('/api/tags/etc.'), get('/api/tags/..'), get('/api/tags/Etc.%20'), get('/api/tags/none.'),
    send_json('PUT', '/api/tags/etc.', {'tags': ['a.', 'b']}), send_json('PUT', '/api/tags/a.', b'{'.decode()),
    send('DELETE', '/api/tags/a.'), send('DELETE', '/api/tags/a.'), _ALL,
])
