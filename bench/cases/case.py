"""Shapes shared by every case file."""
import json
from typing import Dict, List, NamedTuple, Optional
from urllib.parse import quote, urlencode


class Case(NamedTuple):
    method: str
    path: str
    body: Optional[bytes] = None
    content_type: Optional[str] = None

    @property
    def label(self):
        return f'{self.method} {self.path}'


class Group(NamedTuple):
    """Cases sent in order to servers that start on a fresh copy of `seed`."""
    cases: List[Case]
    seed: str = 'tricky'
    env: Dict[str, str] = {}
    # What the candidate's table must hold afterwards when it differs from the reference on purpose: 'seed' or 'empty'.
    candidate_rows: Optional[str] = None
    # Seed of a second database, other.db, next to the served one.
    other_seed: Optional[str] = None


def at(path, **params):
    """Percent-encodes `path` and appends `params`; a list repeats its parameter."""
    query = urlencode(params, doseq=True)
    return quote(path, safe="/%:@!$&'()*+,;=~-._") + (f'?{query}' if query else '')


def get(path, **params):
    return Case('GET', at(path, **params))


def send_json(method, path, value):
    return Case(method, at(path), json.dumps(value).encode(), 'application/json')


def send_form(method, path, fields=()):
    return Case(method, at(path), urlencode(fields, doseq=True).encode(), 'application/x-www-form-urlencoded')


def send_raw(method, path, body, content_type):
    return Case(method, at(path), body, content_type)


def send(method, path):
    return Case(method, at(path))
