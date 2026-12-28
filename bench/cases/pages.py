"""Pages served on 127.0.0.1 for the cases that fetch: path -> Page."""
import gzip
import os
import zlib
from typing import Dict, NamedTuple

PORT = int(os.getenv('BENCH_PORT', '5001')) + 8


class Page(NamedTuple):
    body: bytes = b''
    kind: str = 'text/html; charset=utf-8'
    status: int = 200
    headers: Dict[str, str] = {}
    delay: float = 0
    # Status for HEAD when it must differ from GET, to see which one the server sent.
    head_status: int = 0
    # Content-Length to announce when it must be wrong.
    length: int = 0


def _html(head, body='<p>text</p>', **options):
    return Page(f'<!DOCTYPE html><html><head>{head}</head><body>{body}</body></html>'.encode(), **options)


def _meta(name, content, attribute='name'):
    return f'<meta {attribute}="{name}" content="{content}">'


def _encoded(charset, *, kind='text/html', declared=''):
    text = {'tis-620': 'ภาษาไทย ทดสอบ', 'cp874': 'ภาษาไทย “ทดสอบ”…', 'windows-1252': 'Café “smart” – 5 €', 'iso-8859-1': 'Café ÀÉ',
            'utf-16': 'ภาษาไทย 🚀',
            'shift_jis': '日本語', 'utf-8': 'ภาษาไทย 🚀 Café'}[charset]
    return Page(f'<html><head>{declared}<title>{text}</title>{_meta("description", text)}</head></html>'.encode(charset), kind=kind)


def _redirect(status, to):
    return Page(status=status, headers={'Location': to})


_TITLE = '<title>Page title</title>'
_LONG = 'Lorem ipsum dolor sit amet. ' * 40_000  # about 1.1 MB

PAGES = {
    # Title, description and keywords
    '/full': _html(_TITLE + _meta('description', 'Page description') + _meta('keywords', 'one, Two ,three')),
    '/plain': _html(_TITLE),
    '/second': _html('<title>Second page</title>' + _meta('description', 'Second description')),
    '/no-title': _html(_meta('description', 'Only a description')),
    '/empty-title': _html('<title>  \n </title>'),
    '/empty': Page(),
    '/spaces': _html('<title>\n   Many \t  spaces\n\n and\r\nlines\u00a0 \u3000end  </title>' + _meta('description', '  a \n\n  b\tc  ')),
    '/entities': _html('<title>&lt;b&gt; &amp; &quot;q&quot; &#39;a&#39; &copy; &#8364; &#x1F680; &nbsp;| &hellip; '
                       '&unknown; &amp;amp; &notit; &#128; &#0;</title>'
                       + _meta('description', 'Tom &amp; Jerry &#3585;&#x0E01; &ltnot; &copy=1')),
    '/og': _html(_TITLE + _meta('og:description', 'From Open Graph', 'property') + _meta('og:title', 'Open Graph title', 'property')),
    '/og-name': _html(_TITLE + _meta('og:description', 'Open Graph by name')),
    '/description-order': _html(_TITLE + _meta('og:description', 'Open Graph first', 'property') + _meta('description', 'Plain second')),
    '/description-property': _html(_TITLE + _meta('description', 'By property', 'property')),
    '/description-capital': _html(_TITLE + _meta('Description', 'Capital D')),
    '/description-upper': _html(_TITLE + _meta('DESCRIPTION', 'All capitals')),
    '/description-twice': _html(_TITLE + _meta('description', '') + _meta('description', 'Second one')),
    '/no-content': _html(_TITLE + '<meta name="description"><meta name="keywords">'),
    '/keywords-sentence': _html(_TITLE + _meta('keywords', 'this is a long sentence and not a list')),
    '/keywords-and-description': _html(_TITLE + _meta('description', 'Kept') + _meta('keywords',
                                                                                     'this is a long sentence and not a list')),
    '/keywords-same-as-title': _html(_TITLE + _meta('keywords', 'Page title')),
    '/keywords-messy': _html(_TITLE + _meta('keywords', ' , b ,, a ;c,\n B , ภาษา ไทย,a  b, ')),
    '/keywords-capital': _html(_TITLE + _meta('Keywords', 'x,y')),
    # HTML that needs the parsing rules
    '/upper-tags': Page(b'<HTML><HEAD><TITLE>Upper tags</TITLE><META NAME=description CONTENT=unquoted></HEAD></HTML>'),
    '/attributes': _html('<title lang="en" data-x=">">Attributes</title><meta content=\'single "quotes"\' id=x name=\'description\' />'),
    '/title-with-tags': _html('<title>a <b>bold</b> <!-- comment --> title</title>'),
    '/comment': _html('<!-- <title>In a comment</title> --><title>After a comment</title>'),
    '/script': _html('<script>var a = "<title>In a script</title>";</script><style>/* <title>In a style</title> */</style>'
                     '<title>After a script</title>'),
    '/textarea': _html('', '<textarea><title>In a textarea</title></textarea><title>In the body</title>'),
    '/svg': _html('', '<svg><title>In an SVG</title></svg><title>After an SVG</title>'),
    '/noscript': _html('<noscript><title>In a noscript</title></noscript><title>After a noscript</title>'),
    '/template': _html('<template><title>In a template</title></template><title>After a template</title>'),
    '/two-titles': _html('<title>First</title><title>Second</title>'),
    '/unclosed': Page(b'<title>Never closed <p>text'),
    '/fragment': Page(b'<title>No html tag</title><meta name=description content="Loose">'),
    '/not-html': Page(b'just text < 5 & > 3', kind='text/html'),
    '/json': Page(b'{"title": "<title>In JSON</title>"}', kind='application/json'),
    '/binary': Page(bytes(range(256)) * 4, kind='image/png'),
    '/null-byte': Page(b'<title>a\x00b</title>'),
    # Encodings
    '/cp1252-header': _encoded('windows-1252', kind='text/html; charset=windows-1252'),
    '/cp1252-meta': _encoded('windows-1252', declared='<meta charset="windows-1252">'),
    '/cp1252-as-latin1': _encoded('windows-1252', declared='<meta charset="iso-8859-1">'),
    '/latin1': _encoded('iso-8859-1', kind='text/html; charset=ISO-8859-1'),
    '/tis620-meta': _encoded('tis-620', declared='<meta http-equiv="Content-Type" content="text/html; charset=TIS-620">'),
    '/tis620-header': _encoded('tis-620', kind='text/html; charset=tis-620'),
    '/tis620-quotes': _encoded('cp874', declared='<meta charset="tis-620">'),
    '/windows874': _encoded('cp874', kind='text/html; charset=windows-874'),
    '/iso8859-11': _encoded('tis-620', kind='text/html; charset=iso-8859-11'),
    '/shift-jis': _encoded('shift_jis', declared='<meta charset="Shift_JIS">'),
    '/utf8-undeclared': _encoded('utf-8'),
    '/cp1252-undeclared': _encoded('windows-1252'),
    '/utf8-bom': Page(b'\xef\xbb\xbf' + '<title>ภาษาไทย</title>'.encode()),
    '/utf16': _encoded('utf-16', kind='text/html; charset=utf-16'),
    '/header-against-meta': _encoded('utf-8', kind='text/html; charset=windows-1252', declared='<meta charset="utf-8">'),
    '/unknown-charset': _encoded('utf-8', kind='text/html; charset=nothing'),
    '/late-meta': Page(b'<html><!--' + b'x' * 5000 + b'--><meta charset="windows-1252"><title>Caf\xe9</title>', kind='text/html'),
    # Transport
    '/gzip': Page(gzip.compress(b'<title>Gzipped</title>'), headers={'Content-Encoding': 'gzip'}),
    '/deflate': Page(zlib.compress(b'<title>Deflated</title>'), headers={'Content-Encoding': 'deflate'}),
    '/broken-gzip': Page(b'<title>Not gzip</title>', headers={'Content-Encoding': 'gzip'}),
    '/truncated': Page(b'<title>Cut off</title>', length=5000),
    '/huge': _html(_TITLE + _meta('description', 'Before a long body'), f'<p>{_LONG}</p>'),
    '/title-at-the-end': _html('', f'<p>{_LONG}</p><title>At the end</title>'),
    '/slow': _html('<title>Slow page</title>', delay=2),
    '/file.pdf': Page(b'%PDF-1.4', kind='application/pdf', status=500, head_status=200),
    '/FILE.TXT': Page(b'text', kind='text/plain', status=500, head_status=200),
    '/missing.pdf': Page(kind='application/pdf', status=404),
    # Status codes
    '/404': _html('<title>Not found page</title>', status=404),
    '/500': _html('<title>Error page</title>' + _meta('description', 'Broken'), status=500),
    '/503': _html('<title>Later</title>', status=503, headers={'Retry-After': '1'}),
    '/429': _html('', status=429),
    '/403': _html('<title>Forbidden</title>', status=403),
    '/forbidden': _html('<title>Without the slash</title>'),
    '/forbidden/': _html('<title>With the slash</title>', status=403),
    '/204': Page(status=204),
    # Redirects
    '/301': _redirect(301, '/full'),
    '/302': _redirect(302, '/full'),
    '/303': _redirect(303, '/full'),
    '/307': _redirect(307, '/full'),
    '/308': _redirect(308, '/full'),
    '/301-absolute': _redirect(301, f'http://127.0.0.1:{PORT}/plain'),
    '/dir/301-relative': _redirect(301, '../plain?x=1#part'),
    '/301-301': _redirect(301, '/301'),
    '/301-302': _redirect(301, '/302'),
    '/302-301': _redirect(302, '/301'),
    '/301-404': _redirect(301, '/404'),
    '/301-refused': _redirect(301, 'http://127.0.0.1:1/'),
    '/301-nowhere': Page(b'<title>No Location</title>', status=301),
    '/301-ไทย': _redirect(301, '/%E0%B9%84%E0%B8%97%E0%B8%A2'),
    '/ไทย': _html('<title>Thai address</title>'),
    '/loop': _redirect(302, '/loop'),
}
# 10 redirects are followed, the 11th is not.
PAGES.update({f'/hop{i}': _redirect(301, f'/hop{i - 1}') for i in range(1, 12)}, **{'/hop0': _html('<title>After many hops</title>')})
