import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Bookmark } from '../bookmark/bookmark.ts'
import { countTags, hasTag, splitTags, UNTAGGED } from './names.ts'

function tagged(id: number, ...tags: string[]): Bookmark {
  return { id, url: `https://a.test/${id}`, title: '', tags, description: '' }
}

test('typed tags are trimmed, and empty or repeated ones dropped', () => {
  assert.deepEqual(splitTags(' news, todo ,,news,ทำ อาหาร '), ['news', 'todo', 'ทำ อาหาร'])
  assert.deepEqual(splitTags('  '), [])
})

test('tags are counted with the most used first and the untagged bookmarks among them', () => {
  assert.deepEqual(countTags([tagged(1, 'b', 'a'), tagged(2, 'b'), tagged(3), tagged(4)]), [
    { tag: UNTAGGED, count: 2 },
    { tag: 'b', count: 2 },
    { tag: 'a', count: 1 },
  ])
})

test('a bookmark without tags belongs to the untagged ones only', () => {
  assert.equal(hasTag(tagged(1), UNTAGGED), true)
  assert.equal(hasTag(tagged(1, 'a'), UNTAGGED), false)
  assert.equal(hasTag(tagged(1, 'a'), 'a'), true)
})
