import type { Bookmark } from '../bookmark/bookmark.ts'

/** Stands for the bookmarks without tags. */
export const UNTAGGED = ''

export type TagCount = { tag: string; count: number }

/** "news, todo ,,news" → ["news", "todo"] */
export function splitTags(text: string): string[] {
  const names = text.split(',').map((name) => name.trim())
  return [...new Set(names)].filter((name) => name !== '')
}

export function hasTag(bookmark: Bookmark, tag: string): boolean {
  return tag === UNTAGGED ? bookmark.tags.length === 0 : bookmark.tags.includes(tag)
}

/** Every tag in use with its number of bookmarks, most used first. */
export function countTags(bookmarks: Bookmark[]): TagCount[] {
  const counts = new Map<string, number>()
  for (const { tags } of bookmarks) {
    for (const tag of tags.length > 0 ? tags : [UNTAGGED]) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'th'))
}

const COLORS = 5

/** The same tag always gets the same strip of film, 0 to 4. */
export function colorOf(tag: string): number {
  let sum = 0
  for (const letter of tag) sum = (sum * 31 + (letter.codePointAt(0) ?? 0)) % 9973
  return sum % COLORS
}
