import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UNTAGGED } from './tag/names.ts'
import { readView, type View, viewSearch } from './view.ts'

test('the address brings back the same view', () => {
  const views: View[] = [
    { query: 'กาแฟ & นม', tag: 'c++', sort: 'title' },
    { query: '', tag: UNTAGGED, sort: 'newest' },
    { query: '', tag: null, sort: 'host' },
  ]
  for (const view of views) assert.deepEqual(readView(viewSearch(view)), view)
})

test('the first view needs nothing in the address, and an unknown order is ignored', () => {
  assert.equal(viewSearch({ query: '', tag: null, sort: 'newest' }), '')
  assert.deepEqual(readView('?sort=toString'), { query: '', tag: null, sort: 'newest' })
})
