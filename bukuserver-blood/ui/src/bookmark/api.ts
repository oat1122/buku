import { type Bookmark, type Draft, parseBookmarks } from './bookmark.ts'

/** `ms` is how long the server took to answer, as seen by the browser. */
export type Answer = { bookmarks: Bookmark[]; ms: number }

const MESSAGES: Record<number, string> = {
  403: 'server เปิดแบบอ่านอย่างเดียว จึงแก้ไขไม่ได้',
  404: 'ไม่พบลิงก์นี้แล้ว อาจถูกลบจากที่อื่น ลองโหลดหน้านี้ใหม่',
  409: 'บันทึกไม่ได้ ลิงก์นี้มีอยู่แล้ว',
  422: 'server ไม่รับข้อมูลนี้ ตรวจลิงก์กับแท็กอีกครั้ง',
}

export async function listBookmarks(signal?: AbortSignal): Promise<Answer> {
  return read('bookmarks?order=id', signal)
}

/** Every word must appear somewhere in the address, title, tags or description. */
export async function searchBookmarks(words: string[], signal: AbortSignal): Promise<Answer> {
  const params = new URLSearchParams(words.map((word) => ['keywords', word]))
  params.set('deep', 'true')
  // With one word this flag would turn "blank" and "immutable" into commands of buku.
  if (words.length > 1) params.set('all_keywords', 'true')
  return read(`bookmarks/search?${params}`, signal)
}

/** Fields left empty are filled in from the page when `fetchPage` is set. */
export async function addBookmark(draft: Draft, fetchPage: boolean): Promise<void> {
  const { url, title, tags, description } = draft
  await write('POST', 'bookmarks', {
    url,
    tags,
    fetch: fetchPage,
    ...(title && { title }),
    ...(description && { description }),
  })
}

export async function editBookmark(bookmark: Bookmark, draft: Draft): Promise<void> {
  await checkUnmoved(bookmark)
  await write('PUT', `bookmarks/${bookmark.id}`, draft)
}

export async function deleteBookmark(bookmark: Bookmark): Promise<void> {
  await checkUnmoved(bookmark)
  await write('DELETE', `bookmarks/${bookmark.id}`)
}

/** Ids shift when `buku` or another tab deletes something: never change a bookmark that is not the one on screen. */
async function checkUnmoved(bookmark: Bookmark): Promise<void> {
  const response = await send(`bookmarks/${bookmark.id}`, {})
  const now: unknown = await response.json()
  const url = typeof now === 'object' && now !== null && 'url' in now ? now.url : undefined
  if (url !== bookmark.url) throw new Error('รายการถูกแก้จากที่อื่น จึงยังไม่ได้เปลี่ยนอะไร โหลดหน้านี้ใหม่แล้วลองอีกครั้ง')
}

async function read(path: string, signal?: AbortSignal): Promise<Answer> {
  const start = performance.now()
  const response = await send(path, { signal: signal ?? null })
  const text = await response.text()
  const ms = performance.now() - start
  return { bookmarks: parseBookmarks(JSON.parse(text)), ms }
}

async function write(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: object): Promise<void> {
  await send(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

async function send(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(`../api/${path}`, init).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('ติดต่อ server ไม่ได้ ตรวจว่า server ยังเปิดอยู่', { cause: error })
  })
  if (!response.ok) throw new Error(MESSAGES[response.status] ?? `server ตอบผิดพลาด (${response.status})`)
  return response
}
