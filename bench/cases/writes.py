"""Writes to bookmarks. None may reach the network: a truthy `fetch`, or a PUT of `url` without `title`, uses addresses buku rejects."""
from cases.case import Case, Group, get, send, send_form, send_json, send_raw

_BOOKMARKS, _SEARCH, _REORDER = '/api/bookmarks', '/api/bookmarks/search', '/api/bookmarks/reorder'
_ALL = get(_BOOKMARKS, order='id')

_VALUES = [None, '', ' ', 0, 5, 1.5, -0.0, True, False, [], ['a'], {}, {'a': 1}, 'text', 'false', 'True', 'ไทย', '🚀', 'a\x00b', '\ud800',
           10**20]


def _create(**fields):
    return send_json('POST', _BOOKMARKS, fields)


def _edit(index, **fields):
    return send_json('PUT', f'{_BOOKMARKS}/{index}', fields)


def _edit_values(index, fields):
    return [step for value in _VALUES for step in (_edit(index, **fields(value)), get(f'{_BOOKMARKS}/{index}'))]


CREATE = Group([
    _create(),
    _create(url='https://new.test/'),
    _create(url='https://new.test/'),
    _create(url='https://NEW.test/'),
    _create(url='http://example.com/'),
    _create(url='https://full.test/', title='Full', description='Everything set', tags=['Zeta', 'alpha', ' Alpha ', 'two words']),
    _create(url='https://full.test/2', title='', description='', tags=[]),
    _create(url='https://full.test/3', title=None, description=None, tags=None, fetch=None),
    _create(url='https://full.test/4', title='Extra field', other=1, id=99, index=99, flags=1),
    _create(url='https://unicode.test/หน้า/🚀', title='ภาษาไทย ทดสอบ 🚀', description='Ünïcödé\nสองบรรทัด\ttab "quote" \\ </b>',
            tags=['ไทย', 'Ünïcödé', '🚀', 'É']),
    _create(url='https://tags.test/', tags=["it's", '"q"', '100%', 'a_b', '#hash', 'back`tick', '.net', '\ta\n']),
    _create(url='https://sort.test/', tags=['é', 'z', 'a', 'Z', 'ก', '🚀', 'ab', 'a b', 'a-b', 'aB']),
    _create(url='  https://spaces.test/  '), _create(url=' '), _create(url='no scheme'),
    _create(url='https://long.test/' + 'x' * 5000, title='y' * 100_000),
    *(_create(url=value) for value in _VALUES),
    *(_create(url=f'https://title.test/{i}', title=value) for i, value in enumerate(_VALUES)),
    *(_create(url=f'https://desc.test/{i}', description=value) for i, value in enumerate(_VALUES)),
    *(_create(url=f'https://tags.test/{i}', tags=value) for i, value in enumerate(_VALUES)),
    *(_create(url=f'https://tag.test/{i}', tags=['ok', value]) for i, value in enumerate(_VALUES)),
    *(_create(url=f'nodots{i}', title='t', fetch=value) for i, value in enumerate((None, False, 'false', 'no', 0, 1, [], ''))),
    _create(url='', title=5, tags='x', description=[]),
    _create(title='no address', tags=['a,b', '', 'ok', 5]),
    _ALL, get('/api/tags'),
])

_ROW = b'{"url": "https://raw.test/%d", "title": "raw"}'

BODIES = Group([
    *(send_raw(method, target, body, 'application/json')
      for method, target in (('POST', _BOOKMARKS), ('PUT', f'{_BOOKMARKS}/1'), ('PUT', f'{_BOOKMARKS}/1/2'), ('POST', _REORDER))
      for body in (b'', b' ', b'{', b'{"url": ', b"{'url': 'x'}", b'null', b'[]', b'[1]', b'"text"', b'5', b'true', b'{}', b'{} trailing',
                   b'{"title": "a",}',
                   b'\xff', b'{"title": "\xff"}', b'\xef\xbb\xbf{}')),
    *(send_raw('POST', _BOOKMARKS, _ROW % i, kind) for i, kind in enumerate((
        'application/json; charset=utf-8', 'APPLICATION/JSON', 'application/vnd.api+json', 'text/json', 'text/plain',
        'application/x-www-form-urlencoded',
        'application/jsonp', ';', 'application/json;', 'multipart/form-data'))),
    send('POST', _BOOKMARKS), send('PUT', f'{_BOOKMARKS}/1'), send('PUT', f'{_BOOKMARKS}/1/2'), send('POST', _REORDER),
    send_raw('PUT', f'{_BOOKMARKS}/999', b'{', 'application/json'), send_raw('PUT', f'{_BOOKMARKS}/2/1', b'{', 'application/json'),
    send_raw('PUT', f'{_BOOKMARKS}/999', b'{}', 'text/plain'),
    send_raw('POST', _BOOKMARKS, b'{"url": "https://twice.test/a", "url": "https://twice.test/b"}', 'application/json'),
    send_raw('POST', _BOOKMARKS, b'{"url": "https://escape.test/\\u0e01\\ud83d\\ude80\\/", "title": "\\u0000 \\t \\"x\\""}',
             'application/json'),
    send_raw('POST', _BOOKMARKS, b'{"url": NaN}', 'application/json'), send_raw('POST', _BOOKMARKS, b'{"url": 1e400}', 'application/json'),
    send_raw('POST', _BOOKMARKS, b'{"url": "https://raw-newline.test/", "title": "a\nb"}', 'application/json'),
    send_raw('POST', _BOOKMARKS, b'  \n{"url": "https://white.test/"}\n ', 'application/json'),
    _ALL,
])

EDIT = Group([
    _edit(1), _edit(1, title=None, url=None, tags=None, description=None), _edit(1, fetch=False), _edit(1, other=1),
    _edit(999), _edit(999, title='none'), _edit(0, title='none'), _edit(999, tags='x'), _edit(10**20, title='x'),
    _edit(1, title='New title'), _edit(1, title=''), _edit(1, title='  spaced  '), _edit(1, description='New'), _edit(1, description=''),
    _edit(1, tags=['One', 'two', 'ONE ']), _edit(1, tags=[]), _edit(1, tags=['+', 'a']), _edit(1, tags=['-', 'a']), _edit(1, tags=['+a']),
    _edit(2, url='https://moved.test/', title='Moved'), _edit(2, url='https://moved.test/', title='Same address'),
    _edit(2, url='http://example.com/', title='Taken address', tags=['kept'], description='kept?'),
    _edit(2, url='', title='x'), _edit(2, url=' ', title='Blank address'),
    _edit(2, url='https://ไทย.test/', title='ไทย', tags=['ไทย'], description='🚀'),
    _edit(3, url='javascript:void(9)'), _edit(3, url='nodots', tags=['x']), _edit(3, url='http://.starts.with.dot'),
    _edit(3, url='javascript:void(9)', title=None),
    _edit(13, title='Row with flags=1'), _edit(13, tags=['x'], description='y'),
    *_edit_values(4, lambda value: {'title': value}), *_edit_values(5, lambda value: {'description': value}),
    *_edit_values(6, lambda value: {'tags': value}),
    *_edit_values(7, lambda value: {'url': value, 'title': 't'}), *_edit_values(8, lambda value: {'tags': ['ok', value]}),
    _edit(9, title='x', tags=['a,b']),
    _ALL,
])

DELETE = Group([
    send('DELETE', f'{_BOOKMARKS}/999'), send('DELETE', f'{_BOOKMARKS}/0'), send('DELETE', f'{_BOOKMARKS}/{10**20}'),
    send('DELETE', f'{_BOOKMARKS}/abc'),
    send('DELETE', f'{_BOOKMARKS}/27'), _ALL, send('DELETE', f'{_BOOKMARKS}/1'), _ALL, send('DELETE', f'{_BOOKMARKS}/12'),
    send('DELETE', f'{_BOOKMARKS}/12'),
    get(f'{_BOOKMARKS}/12'), _ALL, _create(url='https://after-delete.test/'), send_json('DELETE', f'{_BOOKMARKS}/1', {'ignored': True}),
    _ALL,
])

CLEAR = Group([
    send('DELETE', _BOOKMARKS), _ALL, get('/api/tags'), send('DELETE', _BOOKMARKS), send('DELETE', f'{_BOOKMARKS}/1'),
    send('DELETE', f'{_BOOKMARKS}/1/1'),
    send_json('POST', _REORDER, {'order': ['id']}), send_form('DELETE', _SEARCH, {'keywords': 'x'}), _create(url='https://first.test/'),
    _ALL,
])

DELETE_GAPS = Group([
    send('DELETE', f'{_BOOKMARKS}/2'), send('DELETE', f'{_BOOKMARKS}/3'), _ALL, send('DELETE', f'{_BOOKMARKS}/2/4'), _ALL,
    send_json('PUT', f'{_BOOKMARKS}/1/3', {'1': {'title': 'a'}, '2': {'title': 'b'}, '3': {'title': 'c'}}), _ALL,
    send_json('POST', _REORDER, {'order': ['-title']}), _ALL,
], seed='gaps')


def _edit_range(first, last, body):
    return send_json('PUT', f'{_BOOKMARKS}/{first}/{last}', body)


# From test_api_bookmark_range in tests/test_server.py
RANGE_EDIT = Group([
    _edit_range(1, 2, {'1': {'tags': ['tag1 A', 'tag1 B', 'tag1 C']}, '2': {'tags': ['tag2']}}), get(f'{_BOOKMARKS}/1/2'),
    _edit_range(1, 2, {'1': {'title': 'Bookmark 1', 'tags': ['tag1 C', 'tag1 A'], 'del_tags': True},
                       '2': {'title': 'Bookmark 2', 'tags': ['-', 'tag2'], 'del_tags': False}}), get(f'{_BOOKMARKS}/1/2'),
    _edit_range(2, 1, {}), _edit_range(1, 2, {}), _edit_range(1, 2, {'1': {'tags': []}}), _edit_range(1, 2, {'1': {}, '2': {}}),
    _edit_range(1, 2, {'1': {'tags': ['ok', 'with,delim']}, '2': {'tags': 'string'}}), _edit_range(1, 2, {'1': None, '2': {'title': 'x'}}),
    _edit_range(1, 99, {}), _edit_range(0, 1, {'0': {'title': 'zero'}, '1': {'title': 'one'}}),
    _edit_range(1, 1, {'1': {'title': 'one'}, '2': {'title': 'ignored'}}),
    _edit_range(1, 2, {'1': {'title': 'not saved'}, '2': {'url': ''}}),
    _edit_range(3, 5, {'3': {'title': 'saved before the failure'}, '4': {'title': 't', 'url': 'http://slashdot.org'},
                       '5': {'title': 'after the failure'}}),
    _edit_range(6, 6, {'6': {'tags': ['new'], 'del_tags': True}}), _edit_range(6, 6, {'6': {'del_tags': True}}),
    _edit_range(6, 6, {'6': {'tags': [], 'del_tags': True}}),
    _edit_range(7, 7, {'7': {'tags': ['URL', 'missing'], 'del_tags': True}}), _edit_range(8, 8, {'8': {'title': '', 'description': ''}}),
    *(_edit_range(9, 9, {'9': value}) for value in (None, [], 'text', 5, True, False, '')),
    *(_edit_range(10, 10, {'10': {'tags': ['ไทย'], 'del_tags': value}}) for value in ('false', 'true', 'yes', 0, 1, '', None, [], [1])),
    _ALL,
])

RANGE_DELETE = Group([
    send('DELETE', f'{_BOOKMARKS}/2/1'), send('DELETE', f'{_BOOKMARKS}/1/99'), send('DELETE', f'{_BOOKMARKS}/1/x'),
    send('DELETE', f'{_BOOKMARKS}/5/5'), _ALL, send('DELETE', f'{_BOOKMARKS}/2/4'), _ALL, send('DELETE', f'{_BOOKMARKS}/20/23'), _ALL,
    send('DELETE', f'{_BOOKMARKS}/1/19'), _ALL,
])

RANGE_FROM_ZERO = Group([send('DELETE', f'{_BOOKMARKS}/0/2')])

# Python stores part of these: a body in UTF-16, and tags appended before the address turns out to be taken.
ALL_OR_NOTHING = Group([
    send_raw('POST', _BOOKMARKS, '{"url": "https://utf16.test/"}'.encode('utf-16'), 'application/json'),
    _edit_range(3, 3, {'3': {'title': 't', 'url': 'http://slashdot.org', 'tags': ['appended before the failure']}}),
], candidate_rows='seed')


def _delete_found(**fields):
    return send_form('DELETE', _SEARCH, fields)


SEARCH_DELETE = Group([
    send('DELETE', _SEARCH), send_form('DELETE', _SEARCH), _delete_found(keyword='test'), _delete_found(keywords=''),
    _delete_found(keywords='nothing matches'),
    Case('DELETE', f'{_SEARCH}?keywords=test'), send_json('DELETE', _SEARCH, {'keywords': ['test']}),
    send_raw('DELETE', _SEARCH, b'keywords=test', 'text/plain'),
    _delete_found(keywords='(', regex='true'), _delete_found(keywords='foo_bar'), _ALL,
    _delete_found(keywords=['#ftp', '.About'], markers='true'), _ALL,
    _delete_found(keywords=['test', 'case'], all_keywords='true'), _ALL, _delete_found(keywords='immutable', all_keywords='true'),
    _delete_found(keywords='blank', all_keywords='true'), _ALL, _delete_found(keywords='ไทย'),
    _delete_found(keywords='example', deep='true', order='-id'), _ALL,
    _delete_found(keywords='.', regex='true'), _ALL,
])


def _reorder(*order):
    return send_json('POST', _REORDER, {'order': list(order)})


# From test_sort_and_reorder in tests/test_bukuDb.py
REORDER = Group([step for order in (
    ['+id'], [], ['-metadata', '+netloc', '-url', 'id'], ['-metadata', '+netloc', 'url', 'id'],
    ['+title', '-tags', 'description', 'index', 'uri'],
    ['# tEst  ', '#invalid tag', '-index'], ['-#  teSt ', '-index'], ['-id'], ['netloc'], ['unknown'], ['desc', '-#ไทย'],
) for step in (_reorder(*order), _ALL)] + [
    *(send_json('POST', _REORDER, {'order': value}) for value in _VALUES),
    *(send_json('POST', _REORDER, {'order': ['title', value]}) for value in _VALUES),
    _reorder('#invalid,tag', '-index'), _reorder('title', ''), send_json('POST', _REORDER, {}), send_json('POST', _REORDER, {'other': 1}),
    send_form('POST', _REORDER, {'order': 'id'}), _ALL,
])

READONLY = Group([
    get(f'{_BOOKMARKS}/1'), _create(url='https://readonly.test/'), _edit(1, title='changed'), send('DELETE', f'{_BOOKMARKS}/1'),
    send_json('PUT', f'{_BOOKMARKS}/1/1', {'1': {'title': 'changed'}}), send('DELETE', f'{_BOOKMARKS}/1/2'),
    send_form('DELETE', _SEARCH, {'keywords': 'foo'}),
    _reorder('-id'), send_json('PUT', '/api/tags/test', {'tags': ['other']}), send('DELETE', '/api/tags/other'),
    send('DELETE', _BOOKMARKS),
], env={'BUKUSERVER_READONLY': 'true'}, candidate_rows='seed')
