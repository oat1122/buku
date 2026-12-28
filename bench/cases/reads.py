"""GET of bookmarks: one, all, ordered, ranges."""
from cases.case import Case, Group, get
from cases.rows import TRICKY

LAST = len(TRICKY)

# Sent as they are: percent-encoding is part of the case. run.py compares these before it measures.
GENERATED = [Case('GET', f'/api/bookmarks{path}') for path in (
    *(f'/{i}' for i in range(1, 201)),
    '/1000', '/0', '/1001', '/999999999', '/-1', '/abc', '/1a', '/1.5', '/%31', '/1/', '/1?x=2', '/9223372036854775807',
    '/99999999999999999999',
    '', '?', '?x=1', '?reorder=1', '/', '?order=id')]

GENERATED_ROWS = Group([*GENERATED, *(Case('GET', f'/api/bookmarks{path}') for path in (
    '?order=netloc', '?order=-title&order=netloc', '/1/100', '/900/1000', '/search?keywords=python', '/search?keywords=example42',
    '/search?keywords=zeppelin',
    '/search?keywords=pyth&deep=true', '/search?keywords=pyth.n&regex=true', '/search?keywords=python&keywords=nebula&all_keywords=true')),
    get('/api/tags'), get('/api/tags/python')], seed='generated')

ORDERS = [
    ['id'], ['+id'], ['-id'], ['index'], ['-index'], [''], ['+'], ['-'],
    ['url'], ['-url'], ['uri'], ['+uri'], ['title'], ['-title'], ['metadata'], ['-metadata'],
    ['desc'], ['-desc'], ['description'], ['-description'], ['tags'], ['-tags'],
    ['netloc'], ['-netloc'], ['netloc', 'url'], ['netloc', '-url'], ['-netloc', '-title'],
    ['-metadata', '+netloc', '-url', 'id'], ['+title', '-tags', 'description', 'index', 'uri'],
    ['# tEst  ', '#invalid,tag', '-index'], ['-#  teSt ', '-#invalid,tag', '-index'],
    ['#test'], ['-#test'], ['+#test', 'url'], ['#ไทย', '-id'], ['#straße'], ['#STRASSE', '#Straße'], ["#a'b"], ['#100%'], ['#a_b'],
    ['#c++', '-#c#', 'id'], ['#'], ['#,'], ['##'], ['# '],
    ['TITLE'], ['-TiTlE'], ['  title'], ['title  '], ['- title'], ['+ title'], ['--title'], ['+-id'],
    ['unknown'], ['unknown', '-id'], ['flags'], ['-flags', 'id'], ['title,-id'], ['id;DROP TABLE bookmarks'],
    ['title', 'title'], ['title', '-title'], ['id', '-id'],
]

READS = Group([
    *(get(f'/api/bookmarks/{i}') for i in range(0, LAST + 2)),
    get('/api/bookmarks'),
    *(get('/api/bookmarks', order=order) for order in ORDERS),
    Case('GET', '/api/bookmarks?order'),
    Case('GET', '/api/bookmarks?order='),
    Case('GET', '/api/bookmarks?order=%2Btitle&order=%2Did'),
    Case('GET', '/api/bookmarks?order=+title'),
    Case('GET', '/api/bookmarks?ORDER=-id'),
    Case('GET', '/api/bookmarks?order=%FF'),
    Case('GET', '/api/bookmarks?order=-id&order[]=title'),
])

_RANGES = [(1, 3), (1, 1), (LAST, LAST), (1, LAST), (3, 1), (1, LAST + 1), (LAST + 1, LAST + 2), (0, 0), (0, 2), (5, 9),
           (1, 9223372036854775807), (1, 99999999999999999999)]

RANGES = Group([
    *(get(f'/api/bookmarks/{a}/{b}') for a, b in _RANGES),
    *(Case('GET', path) for path in ('/api/bookmarks/1/2/', '/api/bookmarks/-1/2', '/api/bookmarks/1/x', '/api/bookmarks/01/02',
                                     '/api/bookmarks/1/2?order=-id', '/api/bookmarks/%31/2')),
])

GAPS = Group([
    get('/api/bookmarks'), get('/api/bookmarks/2'), get('/api/bookmarks/3/4'), get('/api/bookmarks/1/3'), get('/api/bookmarks/1/6'),
    get('/api/bookmarks/2/2'), get('/api/tags'), get('/api/bookmarks/search', keywords='three'),
], seed='gaps')

EMPTY = Group([
    get('/api/bookmarks'), get('/api/bookmarks', order='-id'), get('/api/bookmarks/1'), get('/api/bookmarks/1/2'),
    get('/api/bookmarks/0/0'),
    get('/api/tags'), get('/api/tags/tag1'), get('/api/bookmarks/search', keywords='x'),
], seed='empty')
