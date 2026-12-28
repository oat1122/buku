"""Create a deterministic fake bookmark database: seed_db.py <out.db> <rows>."""
import os
import random
import sqlite3
import sys

WORDS = 'alpha bravo cloud delta echo forest garden harbor island jungle kernel lantern matrix nebula ocean python'.split()
TITLE_EXTRAS = ['', ' ภาษาไทย', ' "quoted"', ' café', ' <tag> & more', ' 🚀']
# In the description of 1 % of the rows; chosen by id so that the random sequence stays the same.
RARE_WORD, RARE_EVERY = 'zeppelin', 100


def rows(count):
    rng = random.Random(42)
    for i in range(1, count + 1):
        tags = sorted(set(rng.sample(WORDS, rng.randint(0, 5))))
        title = ' '.join(rng.sample(WORDS, 4)).title() + TITLE_EXTRAS[i % len(TITLE_EXTRAS)]
        desc = ' '.join(rng.choices(WORDS, k=rng.randint(0, 30)))
        if i % RARE_EVERY == 50:
            desc = f'{desc} {RARE_WORD}'.strip()
        yield i, f'https://example{i % 97}.test/{rng.choice(WORDS)}/{i}?q=a%20b', title, ',' + ''.join(t + ',' for t in tags), desc, 0


def create(path, records):
    """Writes (id, url, title, tags, description, flags) records to a new database."""
    if os.path.exists(path):
        os.remove(path)
    conn = sqlite3.connect(path)
    # Same DDL as BukuDb.initdb() in buku.py
    conn.execute("CREATE TABLE if not exists bookmarks (id integer PRIMARY KEY, URL text NOT NULL UNIQUE, "
                 "metadata text default '', tags text default ',', desc text default '', flags integer default 0)")
    conn.executemany('INSERT INTO bookmarks VALUES (?, ?, ?, ?, ?, ?)', records)
    conn.commit()
    conn.close()


if __name__ == '__main__':
    create(sys.argv[1], rows(int(sys.argv[2])))
