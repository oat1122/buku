"""Accepted differences: case label -> status of each side and why. Equal answers are always accepted."""
from typing import NamedTuple


class Known(NamedTuple):
    reference: int
    candidate: int
    reason: str


_PROMPT = 'buku asks for confirmation on the terminal before it deletes from 0'
_SWAGGER = 'no Swagger UI'
_OVERFLOW = 'sqlite3 raises OverflowError in Python'

KNOWN = {
    'GET /api/bookmarks/99999999999999999999': Known(500, 404, _OVERFLOW),
    'GET /api/bookmarks?order=id': Known(200, 501, 'ordering is not ported yet: remove this line with the port'),
    'DELETE /api/bookmarks/0/2': Known(500, 200, _PROMPT),
    'GET /apidocs/': Known(200, 404, _SWAGGER),
    'GET /apispec_1.json': Known(200, 404, _SWAGGER),
}

# In the group `readonly` only; Python merely hides the buttons of its pages.
READONLY = Known(200, 403, 'BUKUSERVER_READONLY blocks every write')
