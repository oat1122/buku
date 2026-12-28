import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coalesce } from './coalesce.ts'

test('calls during a run lead to exactly one more run', async () => {
  let started = 0
  let active = 0
  const refresh = coalesce(async () => {
    started += 1
    active += 1
    assert.equal(active, 1)
    await new Promise((resolve) => setTimeout(resolve, 5))
    active -= 1
  })
  await Promise.all([refresh(), refresh(), refresh()])
  assert.equal(started, 2)
  await refresh()
  assert.equal(started, 3)
})

test('a failed run does not block the next one', async () => {
  let works = false
  const refresh = coalesce(async () => {
    if (!works) throw new Error('offline')
  })
  await assert.rejects(refresh(), /offline/)
  works = true
  await refresh()
})
