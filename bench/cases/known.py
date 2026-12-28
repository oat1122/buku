"""Accepted differences: which case, the status of each side and why. Equal answers are always accepted."""
import re
from typing import Callable, NamedTuple, Optional, Tuple


class Known(NamedTuple):
    references: Tuple[int, ...]
    candidate: int
    reason: str


class Rule(NamedTuple):
    applies: Callable
    known: Known


def _path(pattern):
    return lambda case: re.fullmatch(pattern, case.label)


def _page(*names):
    """A page of page_server.py sent as the form field `url`."""
    return lambda case: case.path in ('/api/fetch_data', '/api/network_handle') and any(
        (case.body or b'').endswith(f'%2F{name}'.encode()) for name in names)


def _body(*parts):
    return lambda case: any(part in (case.body or b'') for part in parts)


_RULES = [
    Rule(_path(r'(GET|PUT|DELETE) /api/bookmarks/\d{20,}'), Known((500,), 404, 'sqlite3 raises OverflowError in Python')),
    Rule(_path(r'(GET|PUT|DELETE) /api/bookmarks/0/\d+'), Known((500,), 404, 'a range from 0 crashes Python')),
    Rule(_path(r'GET /api/bookmarks/\d+/\d+'), Known((500,), 200, 'a range with missing ids crashes Python')),
    Rule(_path(r'GET /api/bookmarks/search\?.*regex=true.*'),
         Known((200, 500), 422, 'expressions with a comma crash Python; a few others are not supported')),
    Rule(_path(r'GET (/apidocs/|/apispec_1\.json)'), Known((200,), 404, 'no Swagger UI')),
    Rule(_path(r'GET (//api/tags|/api//tags|/api/%74ags|/api/bookmarks/%E0%B9%91)'),
         Known((200, 308), 404, 'paths are taken literally, ids are ASCII digits')),
    Rule(_path(r'GET (/api/bookmarks%2F1|/api/tags/a%2Fb)'), Known((200, 404), 400, 'an encoded slash is refused')),
    Rule(_body(b'\\ud800', b'NaN'), Known((200, 409, 422, 500), 400, 'JSON must be well-formed: no lone surrogates, no NaN')),
    Rule(_page('cp1252-as-latin1', 'tis620-quotes', 'windows874'), Known((200,), 200, 'more old character sets are decoded')),
    Rule(_page('shift-jis', 'utf16', 'deflate'), Known((200,), 200, 'pages in these encodings get no title')),
    Rule(_page('unknown-charset'), Known((200,), 200, 'an unknown character set gives empty texts, not null')),
    Rule(_body(b'\xff\xfe{'), Known((200,), 400, 'JSON must be UTF-8')),
]

# In the group `readonly` only; Python merely hides the buttons of its pages.
_READONLY = Known((200,), 403, 'BUKUSERVER_READONLY blocks every write')


def known_difference(group: str, case) -> Optional[Known]:
    if group == 'readonly' and case.method != 'GET':
        return _READONLY
    return next((rule.known for rule in _RULES if rule.applies(case)), None)
