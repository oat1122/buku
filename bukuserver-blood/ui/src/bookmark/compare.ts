import type { Bookmark, Draft } from './bookmark.ts'

/** The addresses that are new or have other contents in `after`, and whether the lists are equal in every way. */
export function compareLists(before: Bookmark[], after: Bookmark[]): { same: boolean; changed: Set<string> } {
  const known = new Map(before.map((bookmark) => [bookmark.url, bookmark]))
  const changed = new Set<string>()
  for (const bookmark of after) {
    const old = known.get(bookmark.url)
    if (!old || Object.keys(changedFields(old, bookmark)).length > 0) changed.add(bookmark.url)
  }
  const moved = after.some(({ id, url }, place) => before[place]?.id !== id || before[place]?.url !== url)
  return { same: before.length === after.length && changed.size === 0 && !moved, changed }
}

/** Only what differs, so that saving keeps what someone else changed in the other fields meanwhile. */
export function changedFields(before: Draft, after: Draft): Partial<Draft> {
  return {
    ...(after.url !== before.url && { url: after.url }),
    ...(after.title !== before.title && { title: after.title }),
    ...(!sameTags(before.tags, after.tags) && { tags: after.tags }),
    ...(after.description !== before.description && { description: after.description }),
  }
}

function sameTags(before: string[], after: string[]): boolean {
  return before.length === after.length && before.every((tag, place) => tag === after[place])
}
