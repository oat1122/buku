"""GET /api/bookmarks/search."""
from cases.case import Case, Group, get

_PATH = '/api/bookmarks/search'
_ON = 'true'


def _find(*keywords, **options):
    return get(_PATH, keywords=list(keywords), **options)


# From test_searchdb in tests/test_bukuDb.py
_SPEC = [
    _find('slashdot'), _find('slashdot|example', regex=_ON), _find('slashdot|example', regex=_ON, order='-title'),
    _find('old,news,old'), _find('bold,news,old'), _find('#test', markers=_ON), _find('#es,test', markers=_ON), _find('#te', markers=_ON),
    _find('#,te', markers=_ON), _find('#,es', markers=_ON), _find('#,es,te', markers=_ON),
    _find('>for', ':com', markers=_ON, all_keywords=_ON), _find('>for', ':com', markers=_ON), _find('>test', markers=_ON),
    _find('>test', markers=_ON, deep=_ON, order='title'),
]

# From test_search_tokens in tests/test_bukuDb.py
_TOKENS = ['', '*', ':', '>', '.', '#', '#,', '# ,, ,', '#, ,, ,', 'foo, bar?, , baz', '*foo, bar?, , baz', '.foo, bar?, , baz',
           ':foo, bar?, , baz',
           '>foo, bar?, , baz', '#foo, bar?, , baz', '#,foo, bar?, , baz']

_WORDS = ['test', 'TEST', 'tes', 'foo', 'foo_bar', 'foo-bar', 'foo.bar', 'bar', 'c++', 'C#', '.net', '(notes)', 'notes)', '&', '50%',
          '50%_`off', '%', '_', '`',
          "doesn't", "'quote", 'café', 'CAFÉ', 'cafe', 'caf', 'ภาษาไทย', 'ไทย', 'ทดสอบ', 'ที่', 'ยาว', 'ปนกัน', '๑๒๓', '🚀', '❤️', 'emoji',
          'zażółć', 'ŻÓŁĆ', 'jaźń', 'strasse', 'straße', 'STRAßE', 'istanbul', 'İstanbul', 'ı', 'i', 'sharp', 'ſharp', 'k', '\u212a',
          'σίσυφος', 'ΣΊΣΥΦΟΣ',
          'Ä', 'ä', '%C3%84', 'example.com', 'http', '://', '/', 'a b', 'a  b', ' test', 'test ', ' ', '  ', ',', ',,', ',test', 'test,',
          'test,es', 'a tag',
          'a tag,b tag', 'line one\nline two', 'one\nline', 'indented', '\\', 'backslash', '<b>', '"quoted"', 'null title',
          'pass@auth.test:8080', '1', '0',
          'zzz', 'nothing matches this']

_PATTERNS = [
    # Marks are not word characters in Python
    r'\bไทย\b', r'ภาษา\b', r'\w{4,}\W*ท', r'[ก-ฮ]\B', r'(?<=ภ)\w', r'ş$', r'line$', r'(line two\s*)$', r'(?m)one$', r'\d\Z',
    '.', '^test$', 'test$', '^test', r'\btest\b', r'\d+', r'^\d', r'[๐-๙]', r'\w+@\w+', r'(foo)[-_.]bar', r'(.)\1', r'foo(?=bar)',
    r'foo(?!bar)', r'(?<=foo)bar',
    r'(?P<x>o)(?P=x)', '(?i)TEST', '(?-i:TEST)', '(?s)one.line', '(?m)^line', 'line$', r'padded\Z', r'\Atest', 'a{2}', 's{2,}',
    '[[:alpha:]]', r'\p{L}',
    'café|cafe', 'CAFÉ', '[À-Ö]', 'straSSe', r'\u0e01', r'\N{DIGIT ONE}', r'\x41', '^$', '', '()', 'x*', '(', ')', '[', '*', '+a',
    'a**', r'\\', '\\', '(?z)', 'a(?i)b',
    'a,b', 'foo, bar', ',', '^,test', ',test,', '🚀', '^🚀', r'^.\s',
]

_MIXES = [
    _find('test', 'foo'), _find('test', 'foo', all_keywords=_ON), _find('foo', 'bar', all_keywords=_ON), _find('test', 'test'),
    _find('test', 'case', 'replace_tag'), _find('test', '', 'foo'), _find('', ''), _find('test', '', all_keywords=_ON),
    _find('blank'), _find('blank', all_keywords=_ON), _find('immutable'), _find('immutable', all_keywords=_ON),
    _find('blank', 'test', all_keywords=_ON), _find('blank', all_keywords=_ON, deep=_ON), _find('blank', all_keywords=_ON, regex=_ON),
    _find('Blank', all_keywords=_ON), _find('blank', all_keywords=_ON, order='-id'), _find('immutable', all_keywords=_ON, markers=_ON),
    _find('test', order=['-id']), _find('test', order=['title', '-url']), _find('test', order='netloc'),
    _find('test', 'foo', order='-netloc'),
    _find('test', order='#z'), _find('test', order='unknown'), _find('test', order=''), _find('e', deep=_ON, order=['-tags', 'desc']),
    _find('.test', '#foo', '>bar', ':com', markers=_ON), _find('.test', '#foo', '>bar', ':com', markers=_ON, order='-title'),
    _find('.test'), _find('#test'), _find('*test', markers=_ON), _find('*test'), _find('**test', markers=_ON),
    _find('.te', markers=_ON, deep=_ON),
    _find('#a tag', markers=_ON), _find('#,a tag', markers=_ON), _find('#A TAG', markers=_ON), _find('# test', markers=_ON),
    _find('#c++,c#', markers=_ON),
    _find('#%', markers=_ON), _find('#_', markers=_ON), _find('#`', markers=_ON), _find(':HTTP', markers=_ON),
    _find('.ภาษาไทย', markers=_ON),
    _find('.^test$', markers=_ON, regex=_ON), _find('#^,es', markers=_ON, regex=_ON), _find('#est', markers=_ON, regex=_ON),
    _find('#,est', markers=_ON, regex=_ON),
    _find('test', 'foo', regex=_ON), _find('test', '(', regex=_ON), _find('test', 'foo', regex=_ON, all_keywords=_ON),
    _find('test', regex=_ON, deep=_ON),
]

# Booleans count as set unless they are missing, empty or "false".
_FLAGS = [_find('tes', deep=value) for value in ('true', 'True', 'TRUE', '1', 'yes', 'on', 'false', 'False', '0', 'no', '')]
_FLAGS += [_find('tes', deep=['false', 'true']), _find('tes', deep=['true', 'false']), _find('tes', 'foo', all_keywords='0')]

_INVALID = [
    Case('GET', _PATH), Case('GET', f'{_PATH}?'), Case('GET', f'{_PATH}?keywords'), Case('GET', f'{_PATH}?keywords='),
    Case('GET', f'{_PATH}?keyword=test'),
    Case('GET', f'{_PATH}?deep=true'), Case('GET', f'{_PATH}?order=id'), Case('GET', f'{_PATH}/?keywords=test'),
    Case('GET', f'{_PATH}?keywords=%FF'),
    Case('GET', f'{_PATH}?keywords=a+tag'), Case('GET', f'{_PATH}?keywords=test;foo'), Case('GET', f'{_PATH}?&&keywords=test&&'),
    Case('GET', f'{_PATH}?keywords=te%73t'), Case('GET', f'{_PATH}?keywords=a%00b'), Case('GET', f'{_PATH}?%6Beywords=test'),
]

WORDS = Group([*_SPEC, *(_find(word) for word in _WORDS), *(_find(word, deep=_ON) for word in _WORDS), *_FLAGS, *_INVALID])
MARKERS = Group([*_MIXES,
                 *(_find(token) for token in _TOKENS),
                 *(_find(token, markers=_ON) for token in _TOKENS),
                 *(_find(token, markers=_ON, deep=_ON) for token in _TOKENS)])
REGEX = Group([*(_find(pattern, regex=_ON) for pattern in _PATTERNS),
               *(_find(token, regex=_ON, markers=_ON) for token in _TOKENS)])
