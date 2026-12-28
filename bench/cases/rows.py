"""Hand-written databases: (url, title, tags, description, flags). Ids count from 1 unless a row starts with its own."""
from cases.pages import PORT

TRICKY = [
    # The first three are TEST_BOOKMARKS in tests/test_bukuDb.py.
    ('http://slashdot.org', 'SLASHDOT', ',news,old,', "News for old nerds, stuff that doesn't matter", 0),
    ('http://www.zażółćgęśląjaźń.pl/', 'ZAŻÓŁĆ', ',gęślą,jaźń,zażółć,', 'Testing UTF-8, zażółć gęślą jaźń.', 0),
    ('http://example.com/', 'test', ',es,est,tes,test,', 'a case for replace_tag test', 0),
    ('https://example.com', 'Café Crème', ',café,', 'CAFÉ au lait', 0),
    ('//example.com#', 'no scheme', ',', '', 0),
    ('example.com?', '', ',', '', 0),
    ('HTTP://Example.COM/Path?Q=%C3%84&x=a%20b', 'Mixed Case URL', ',mixed case,url,', 'Ünïcödé ÄÖÜ', 0),
    ('javascript:void(0)', 'foo', ',tag0,', 'stuff', 0),
    ('http://[', 'broken address', ',broken,', 'urlparse fails on this one', 0),
    ('https://ภาษาไทย.example/หน้า/๑๒๓', 'ภาษาไทย ทดสอบ', ',ภาษา ไทย,ไทย,', 'คำอธิบายที่ยาวขึ้น และ English ปนกัน', 0),
    ('https://emoji.test/🚀', '🚀 Launch 👩‍👩‍👧 day', ',🚀,emoji,', 'emoji ❤️ and\ttab', 0),
    ('https://untitled.test/', None, ',null title,', 'title is NULL', 0),
    ('https://fixed.test/', 'Fixed title', ',immutable,test,', 'flags = 1', 1),
    ('https://user:pass@auth.test:8080/a?b=c#d', 'With credentials', ',auth,', 'netloc has a port', 0),
    ('https://percent.test/50%25_off', '50%_`off', ',100%,a_b,back`tick,', "50%_`off and a'quote", 0),
    ('https://punct.test/c++', 'C++ & C# (notes)', ',.net,c#,c++,', 'foo, bar?, , baz', 0),
    ('https://words.test/foo_bar', 'foo-bar foo.bar', ',bar,baz,foo,foo bar,', 'foobar foo_bar', 0),
    ('https://fold.test/', 'STRASSE straße İstanbul ıI', ',i̇stanbul,straße,', 'ſharp \u212a Σίσυφος ΣΊΣΥΦΟΣ', 0),
    ('https://html.test/?a=1&b=<c>', '<b>"quoted" & \'single\'</b>', ',<i>,a&b,"q",', 'line one\nline two\r\n  indented \\ backslash', 0),
    ('about:newtab', 'About', ',', '', 0),
    ('chrome://version/', 'Chrome', ',browser,', '', 0),
    ('ftp://ftp.somedomain.org', 'FTP', ',ftp,', '', 0),
    ('data:,text.with.dots', 'Data', ',', '', 0),
    ('localhost:8080/path', 'Port without scheme', ',local,', '', 0),
    ('8080/path', 'Digits first', ',', '', 0),
    ('https://zzz.test/', 'test', ',test,z,', 'same title as another row', 0),
    ('https://spaces.test/a b', '  padded  title  ', ',a tag,b tag,', '  padded  ', 0),
]

# (id, ...) rows: ids 2 and 5 are missing, as after an outside program deleted them.
GAPS = [
    (1, 'https://one.test/', 'One', ',a,b,', '', 0),
    (3, 'https://three.test/', 'Three', ',b,', '', 0),
    (4, 'https://four.test/', 'Four', ',', '', 0),
    (6, 'https://six.test/', 'Six', ',a,', '', 0),
]

_PAGES = f'http://127.0.0.1:{PORT}'

FETCHED = [
    (f'{_PAGES}/plain', 'Old title', ',old,', 'Old description', 0),
    (f'{_PAGES}/full?1', '', ',', '', 0),
    (f'{_PAGES}/no-title', 'Kept title', ',a,', 'Replaced', 0),
    (f'{_PAGES}/404', 'Kept?', ',b,', 'Kept?', 0),
    (f'{_PAGES}/file.pdf', 'A file', ',c,', '', 0),
    (f'{_PAGES}/second', 'Fixed title', ',fixed,', 'flags = 1', 1),
    ('nodots', 'Bad address', ',', '', 0),
    (f'{_PAGES}/301', 'Moved', ',', '', 0),
]

SEEDS = {'tricky': TRICKY, 'gaps': GAPS, 'pages': FETCHED, 'empty': []}
