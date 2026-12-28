import { useEffect, useMemo, useState } from 'react'
import { type Answer, addBookmark, deleteBookmark, editBookmark, searchBookmarks } from './bookmark/api.ts'
import type { Bookmark, Draft } from './bookmark/bookmark.ts'
import { BookmarkForm } from './bookmark/form.tsx'
import { type Pending, PendingRow } from './bookmark/pending.tsx'
import { BookmarkRow } from './bookmark/row.tsx'
import { SORTS, sortBookmarks } from './bookmark/sort.ts'
import { useBookmarks } from './bookmark/use-bookmarks.ts'
import { messageOf } from './message.ts'
import { TagFlags } from './tag/flags.tsx'
import { countTags, hasTag, UNTAGGED } from './tag/names.ts'
import { isSort, readView, type View, viewSearch } from './view.ts'

const STEP = 30
const NOTICE_MS = 4000

export function App() {
  const { all, fresh, trouble, refresh } = useBookmarks()
  const [view, setView] = useState(() => readView(location.search))
  const [found, setFound] = useState<Answer | null>(null)
  const [shown, setShown] = useState(STEP)
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState<Pending[]>([])
  // Rows with an open form stay on the page, whatever happens to the list around them.
  const [editing, setEditing] = useState<Bookmark[]>([])
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')
  const { query, tag, sort } = view

  useEffect(() => {
    history.replaceState(null, '', `${location.pathname}${viewSearch(view)}`)
  }, [view])

  // Runs again when the bookmarks changed, because that may add or remove a result.
  useEffect(() => {
    const words = query.split(/\s+/).filter((word) => word !== '')
    if (words.length === 0 || !all) return
    const controller = new AbortController()
    searchBookmarks(words, controller.signal).then(setFound, (error: unknown) => {
      if (!controller.signal.aborted) setProblem(messageOf(error))
    })
    return () => controller.abort()
  }, [query, all])

  useEffect(() => {
    if (notice === '') return
    const timer = setTimeout(() => setNotice(''), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  function show(change: Partial<View>) {
    setView({ ...view, ...change })
    setShown(STEP)
    setProblem('')
    if (change.query?.trim() === '') setFound(null)
  }

  async function add(draft: Draft, fetchPage: boolean) {
    const twin = all?.bookmarks.find(({ url }) => url === draft.url)
    if (twin) throw new Error(`มีลิงก์นี้อยู่แล้ว ชื่อ "${twin.title || twin.url}"`)
    setPending((now) => [{ draft, fetchPage, problem: '' }, ...without(now, draft.url)])
    void send(draft, fetchPage)
  }

  async function send(draft: Draft, fetchPage: boolean) {
    try {
      await addBookmark(draft, fetchPage)
      await refresh()
      drop(draft.url)
      setNotice('บันทึกลิงก์แล้ว')
    } catch (error) {
      setPending((now) => now.map((item) => (item.draft.url === draft.url ? { ...item, problem: messageOf(error) } : item)))
    }
  }

  function drop(url: string) {
    setPending((now) => without(now, url))
  }

  async function edit(bookmark: Bookmark, changes: Partial<Draft>) {
    if (Object.keys(changes).length === 0) return
    await editBookmark(bookmark, changes)
    keepOpen(bookmark, false)
    await refresh()
    setNotice('บันทึกลิงก์แล้ว')
  }

  async function remove(bookmark: Bookmark) {
    setProblem('')
    try {
      await deleteBookmark(bookmark)
      await refresh()
      setNotice('ลบลิงก์แล้ว')
    } catch (error) {
      setProblem(messageOf(error))
    }
  }

  function keepOpen(bookmark: Bookmark, isEditing: boolean) {
    setEditing((now) => [...now.filter(({ url }) => url !== bookmark.url), ...(isEditing ? [bookmark] : [])])
  }

  const answer = found ?? all
  const tags = useMemo(() => countTags(all?.bookmarks ?? []), [all])
  const matching = useMemo(() => {
    const bookmarks = answer?.bookmarks ?? []
    return tag === null ? bookmarks : bookmarks.filter((bookmark) => hasTag(bookmark, tag))
  }, [answer, tag])
  const rows = useMemo(() => {
    const open = new Set(editing.map(({ url }) => url))
    for (const { url } of matching) open.delete(url)
    return sortBookmarks([...matching, ...editing.filter(({ url }) => open.has(url))], sort)
  }, [matching, editing, sort])
  const visible = rows.filter(({ url }, place) => place < shown || editing.some((bookmark) => bookmark.url === url))
  const left = rows.length - visible.length

  return (
    <div className="book">
      <header className="cover">
        <h1>buku</h1>
        <TagFlags tags={tags} picked={tag} onPick={(next) => show({ tag: next })} />
        <a className="old-pages" href="../home/">
          หน้าเว็บแบบเดิม
        </a>
      </header>
      <main className="page">
        <div className="search">
          <input
            type="search"
            aria-label="ค้นหาลิงก์"
            placeholder="ค้นหาจากชื่อ ลิงก์ แท็ก หรือคำอธิบาย"
            value={query}
            onChange={(event) => show({ query: event.target.value })}
          />
          <button type="button" className="primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            เพิ่มลิงก์
          </button>
        </div>
        {adding && (
          <BookmarkForm
            isNew
            onSave={async (draft, fetchPage) => {
              await add(draft, fetchPage)
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        )}
        {trouble && (
          <p className="problem" role="alert">
            {trouble} กำลังลองใหม่{all && ' รายการข้างล่างอาจไม่ใช่ล่าสุด'}
          </p>
        )}
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {answer && (
          <div className="summary">
            <output>
              {notice && <strong>{notice} </strong>}
              {matching.length.toLocaleString('th')} ลิงก์{tag !== null && (tag === UNTAGGED ? 'ที่ไม่มีแท็ก' : `ในแท็ก ${tag}`)}
              <span className="speed">server ตอบใน {answer.ms.toFixed(1)} มิลลิวินาที</span>
            </output>
            <label>
              เรียง{' '}
              <select value={sort} onChange={({ target }) => isSort(target.value) && show({ sort: target.value })}>
                {Object.entries(SORTS).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {answer && matching.length === 0 && pending.length === 0 && (
          <p className="empty">
            {all?.bookmarks.length === 0
              ? 'ยังไม่มีลิงก์ กด "เพิ่มลิงก์" เพื่อเก็บลิงก์แรก'
              : tag === null
                ? 'ไม่มีลิงก์ที่ตรง ลองใช้คำสั้นลงหรือน้อยคำลง'
                : 'ไม่มีลิงก์ที่ตรงในแท็กนี้ กดแท็กที่เลือกไว้อีกครั้งเพื่อหาจากทุกแท็ก'}
          </p>
        )}
        <ol className="list">
          {pending.map((item) => (
            <PendingRow
              key={`pending ${item.draft.url}`}
              pending={item}
              onSave={async (draft, fetchPage) => {
                await add(draft, fetchPage)
                if (draft.url !== item.draft.url) drop(item.draft.url)
              }}
              onDrop={() => drop(item.draft.url)}
            />
          ))}
          {visible.map((bookmark) => (
            <BookmarkRow
              key={bookmark.url}
              bookmark={bookmark}
              isFresh={fresh.has(bookmark.url)}
              onEditing={(isEditing) => keepOpen(bookmark, isEditing)}
              onEdit={(changes) => edit(bookmark, changes)}
              onDelete={() => remove(bookmark)}
              onPickTag={(next) => show({ tag: next })}
            />
          ))}
        </ol>
        {left > 0 && (
          <button type="button" className="more" onClick={() => setShown(shown + STEP)}>
            แสดงอีก {Math.min(left, STEP)} จากที่เหลือ {left.toLocaleString('th')} ลิงก์
          </button>
        )}
      </main>
    </div>
  )
}

function without(pending: Pending[], url: string): Pending[] {
  return pending.filter(({ draft }) => draft.url !== url)
}
