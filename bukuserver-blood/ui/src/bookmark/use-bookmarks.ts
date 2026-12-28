import { useEffect, useState } from 'react'
import { watchChanges } from '../live/changes.ts'
import { coalesce } from '../live/coalesce.ts'
import { messageOf } from '../message.ts'
import { type Answer, listBookmarks } from './api.ts'
import { compareLists } from './compare.ts'

const FRESH_MS = 2500
const NONE: ReadonlySet<string> = new Set()

type Loaded = {
  answer: Answer
  /** The addresses that the last change added or edited, for a moment. */
  fresh: ReadonlySet<string>
}

/** All bookmarks, `null` until the first answer, kept current while the page is in view. `trouble` says why they are not. */
export function useBookmarks() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [trouble, setTrouble] = useState('')
  const [refresh] = useState(() =>
    coalesce(async () => {
      try {
        const answer = await listBookmarks()
        setLoaded((before) => merge(before, answer))
        setTrouble('')
      } catch (error) {
        setTrouble(messageOf(error))
      }
    }),
  )

  useEffect(() => {
    void refresh()
    return watchChanges(() => void refresh())
  }, [refresh])

  const fresh = loaded?.fresh ?? NONE
  useEffect(() => {
    if (fresh.size === 0) return
    const timer = setTimeout(() => setLoaded((now) => now && { ...now, fresh: NONE }), FRESH_MS)
    return () => clearTimeout(timer)
  }, [fresh])

  return { all: loaded?.answer ?? null, fresh, trouble, refresh }
}

/** Keeps the old list when nothing changed, so that nothing on the page moves or is computed again. */
function merge(before: Loaded | null, answer: Answer): Loaded {
  if (!before) return { answer, fresh: NONE }
  const { same, changed } = compareLists(before.answer.bookmarks, answer.bookmarks)
  return same ? before : { answer, fresh: changed }
}
