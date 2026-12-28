import assert from 'node:assert/strict'
import { test } from 'node:test'
import { type Bookmark, hostOf, isWebAddress, parseBookmarks } from './bookmark.ts'
import { sortBookmarks } from './sort.ts'

test('an answer of the server becomes bookmarks', () => {
  const body = { status: 0, bookmarks: [{ index: 3, url: 'https://a.test/', title: null, tags: ['x', 'ข่าว'], description: 'd' }] }
  assert.deepEqual(parseBookmarks(body), [{ id: 3, url: 'https://a.test/', title: '', tags: ['x', 'ข่าว'], description: 'd' }])
})

test('an answer of another shape is refused', () => {
  for (const body of [null, 'x', {}, { bookmarks: {} }, { bookmarks: [{ url: 'https://a.test/' }] }]) {
    assert.throws(() => parseBookmarks(body), TypeError)
  }
})

test('only web addresses become links', () => {
  assert.equal(isWebAddress('https://a.test/x'), true)
  assert.equal(isWebAddress("javascript:alert('x')"), false)
  assert.equal(isWebAddress('a.test'), false)
  assert.equal(hostOf('http://a.test:8080/x'), 'a.test:8080')
  assert.equal(hostOf('about:blank'), '')
})

test('each order puts the bookmarks in their place', () => {
  const bookmarks: Bookmark[] = [
    { id: 1, url: 'https://c.test/', title: 'ข่าว 10', tags: [], description: '' },
    { id: 2, url: 'https://a.test/', title: 'ข่าว 9', tags: [], description: '' },
    { id: 3, url: 'https://b.test/', title: 'กาแฟ', tags: [], description: '' },
  ]
  const ids = (sort: Parameters<typeof sortBookmarks>[1]) => sortBookmarks(bookmarks, sort).map(({ id }) => id)
  assert.deepEqual(ids('newest'), [3, 2, 1])
  assert.deepEqual(ids('oldest'), [1, 2, 3])
  assert.deepEqual(ids('title'), [3, 2, 1])
  assert.deepEqual(ids('host'), [2, 3, 1])
})
