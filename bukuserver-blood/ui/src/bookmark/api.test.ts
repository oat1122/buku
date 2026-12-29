import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editBookmark } from './api.ts'
import type { Bookmark, Draft } from './bookmark.ts'

const OPENED: Bookmark = { id: 1, url: 'https://a.test/x', title: 'Old title', tags: ['t'], description: 'my words' }

/** Saves `changes` to a server that has `stored`, and returns the body it was sent. */
async function sentFor(stored: object, changes: Partial<Draft>): Promise<unknown> {
  let sent: unknown
  const before = globalThis.fetch
  globalThis.fetch = async (_path, init) => {
    if (init?.method === 'PUT') sent = JSON.parse(String(init.body))
    return Response.json(stored)
  }
  try {
    await editBookmark(OPENED, changes)
  } finally {
    globalThis.fetch = before
  }
  return sent
}

test('a new address keeps the title and description that the server has', async () => {
  const stored = { ...OPENED, title: 'Title from elsewhere' }
  assert.deepEqual(await sentFor(stored, { url: 'https://a.test/y' }), {
    url: 'https://a.test/y',
    title: 'Title from elsewhere',
    description: 'my words',
  })
})

test('a new address does not undo what was typed in the other fields', async () => {
  assert.deepEqual(await sentFor(OPENED, { url: 'https://a.test/y', title: '' }), {
    url: 'https://a.test/y',
    title: '',
    description: 'my words',
  })
})

test('without a new address only the changed fields are sent', async () => {
  assert.deepEqual(await sentFor(OPENED, { tags: ['u'] }), { tags: ['u'] })
})
