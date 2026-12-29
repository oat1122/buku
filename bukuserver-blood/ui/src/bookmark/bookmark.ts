export type Bookmark = {
  /** Shifts down when an earlier bookmark is deleted, so reload the list after every change. */
  id: number
  url: string
  title: string
  tags: string[]
  description: string
}

export type Draft = Omit<Bookmark, 'id'>

/** Reads the `bookmarks` list of an API answer; throws when it has another shape. */
export function parseBookmarks(body: unknown): Bookmark[] {
  const list = isObject(body) ? body.bookmarks : undefined
  if (!Array.isArray(list)) throw new TypeError('the answer has no list of bookmarks')
  return list.map(parseBookmark)
}

export function parseBookmark(item: unknown): Bookmark {
  if (!isObject(item) || typeof item.index !== 'number' || typeof item.url !== 'string') {
    throw new TypeError('the answer has a bookmark without index or url')
  }
  return {
    id: item.index,
    url: item.url,
    title: typeof item.title === 'string' ? item.title : '',
    tags: Array.isArray(item.tags) ? item.tags.filter((tag) => typeof tag === 'string') : [],
    description: typeof item.description === 'string' ? item.description : '',
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** "https://a.test/x" → "a.test"; an address that is no web page has no host. */
export function hostOf(url: string): string {
  return isWebAddress(url) ? new URL(url).host : ''
}

/** Whether a link may lead there. Bookmarks such as "javascript:…" are shown as text only. */
export function isWebAddress(url: string): boolean {
  return URL.canParse(url) && ['http:', 'https:'].includes(new URL(url).protocol)
}
