import { type Bookmark, hostOf } from './bookmark.ts'

export const SORTS = {
  newest: 'ใหม่สุดก่อน',
  oldest: 'เก่าสุดก่อน',
  title: 'ตามชื่อ',
  host: 'ตามเว็บ',
} as const

export type Sort = keyof typeof SORTS

const byText = new Intl.Collator('th', { numeric: true, sensitivity: 'base' })

export function sortBookmarks(bookmarks: Bookmark[], sort: Sort): Bookmark[] {
  switch (sort) {
    case 'newest':
      return bookmarks.toSorted((a, b) => b.id - a.id)
    case 'oldest':
      return bookmarks.toSorted((a, b) => a.id - b.id)
    case 'title':
      return bookmarks.toSorted((a, b) => byText.compare(a.title, b.title) || a.id - b.id)
    case 'host': {
      const hosts = new Map(bookmarks.map((bookmark) => [bookmark.id, hostOf(bookmark.url)]))
      return bookmarks.toSorted((a, b) => byText.compare(hosts.get(a.id) ?? '', hosts.get(b.id) ?? '') || a.id - b.id)
    }
  }
}
