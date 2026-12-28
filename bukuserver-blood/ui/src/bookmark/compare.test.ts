import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Bookmark } from './bookmark.ts'
import { changedFields, compareLists } from './compare.ts'

const one: Bookmark = { id: 1, url: 'https://a.test/', title: 'A', tags: ['x', 'y'], description: '' }
const two: Bookmark = { id: 2, url: 'https://b.test/', title: 'B', tags: [], description: '' }

test('equal lists are the same', () => {
  assert.deepEqual(compareLists([one, two], [{ ...one, tags: ['x', 'y'] }, two]), { same: true, changed: new Set() })
})

test('new and edited bookmarks are changed, those that only moved up are not', () => {
  assert.deepEqual(compareLists([one, two], [{ ...two, id: 1 }]), { same: false, changed: new Set() })
  assert.deepEqual(compareLists([one], [one, two]), { same: false, changed: new Set([two.url]) })
  assert.deepEqual(compareLists([one, two], [{ ...one, tags: ['x'] }, two]), { same: false, changed: new Set([one.url]) })
})

test('an edit holds only the fields that differ', () => {
  assert.deepEqual(changedFields(one, { ...one, title: 'New', tags: ['x'] }), { title: 'New', tags: ['x'] })
  assert.deepEqual(changedFields(one, { ...one, description: 'd' }), { description: 'd' })
  assert.deepEqual(changedFields(one, one), {})
})
