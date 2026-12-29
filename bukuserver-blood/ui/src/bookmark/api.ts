import { type Bookmark, type Draft, parseBookmark, parseBookmarks } from './bookmark.ts'

/** `ms` is how long the server took to answer, as seen by the browser. */
export type Answer = { bookmarks: Bookmark[]; ms: number }

const MESSAGES: Record<number, string> = {
  403: 'server เปิดแบบอ่านอย่างเดียว จึงแก้ไขไม่ได้',
  404: 'ไม่พบลิงก์นี้แล้ว อาจเพิ่งถูกลบจากที่อื่น',
  409: 'บันทึกไม่ได้ ลิงก์นี้มีอยู่แล้ว',
  422: 'server ไม่รับข้อมูลนี้ ตรวจลิงก์กับแท็กอีกครั้ง',
}

export async function listBookmarks(): Promise<Answer> {
  return read('bookmarks?order=id')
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

export async function editBookmark(bookmark: Bookmark, changes: Partial<Draft>): Promise<void> {
  const { id, title, description } = await findCurrent(bookmark)
  // Given a new address alone, the server replaces both with what it finds on the page, or with nothing.
  const kept = changes.url === undefined ? {} : { title, description }
  await write('PUT', `bookmarks/${id}`, { ...kept, ...changes })
}

export async function deleteBookmark(bookmark: Bookmark): Promise<void> {
  await write('DELETE', `bookmarks/${(await findCurrent(bookmark)).id}`)
}

/**
 * The bookmark as the server has it now. Ids shift when anything is deleted, also by the `buku` command;
 * the address is unique, so it decides.
 */
async function findCurrent({ id, url }: Bookmark): Promise<Bookmark> {
  const response = await request(`bookmarks/${id}`)
  if (response.ok) {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'url' in body && body.url === url) return parseBookmark({ ...body, index: id })
  }
  const { bookmarks } = await listBookmarks()
  const found = bookmarks.find((bookmark) => bookmark.url === url)
  if (!found) throw new Error('ลิงก์นี้ถูกลบหรือถูกเปลี่ยนจากที่อื่นไปแล้ว ถ้ายังต้องการ ให้กด "เพิ่มลิงก์" เพื่อเก็บใหม่')
  return found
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
  const response = await request(path, init)
  if (!response.ok) throw new Error(MESSAGES[response.status] ?? `server ตอบผิดพลาด (${response.status})`)
  return response
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`../api/${path}`, init).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('ติดต่อ server ไม่ได้', { cause: error })
  })
}
