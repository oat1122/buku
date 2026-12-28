import { useEffect, useMemo, useState } from 'react'
import { type Answer, addBookmark, deleteBookmark, editBookmark, listBookmarks, searchBookmarks } from './bookmark/api.ts'
import type { Bookmark, Draft } from './bookmark/bookmark.ts'
import { BookmarkForm } from './bookmark/form.tsx'
import { BookmarkList } from './bookmark/list.tsx'
import { SORTS, type Sort, sortBookmarks } from './bookmark/sort.ts'
import { TagFlags } from './tag/flags.tsx'
import { countTags, hasTag, UNTAGGED } from './tag/names.ts'

export function App() {
  const [all, setAll] = useState<Answer | null>(null)
  const [found, setFound] = useState<Answer | null>(null)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>('newest')
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')
  const [problem, setProblem] = useState('')

  useEffect(() => {
    return load(listBookmarks, setAll, setProblem)
  }, [])

  // Runs again when the list was reloaded, because a change may add or remove a result.

  useEffect(() => {
    const words = query.split(/\s+/).filter((word) => word !== '')
    if (words.length === 0 || !all) return
    return load((signal) => searchBookmarks(words, signal), setFound, setProblem)
  }, [query, all])

  async function change(work: Promise<void>, done: string) {
    await work
    setNotice(done)
    setProblem('')
    try {
      setAll(await listBookmarks())
    } catch (error) {
      setProblem(messageOf(error))
    }
  }

  async function add(draft: Draft, fetchPage: boolean) {
    await change(addBookmark(draft, fetchPage), 'บันทึกลิงก์แล้ว')
    setAdding(false)
  }

  async function remove(bookmark: Bookmark) {
    try {
      await change(deleteBookmark(bookmark), 'ลบลิงก์แล้ว')
    } catch (error) {
      setNotice('')
      setProblem(messageOf(error))
    }
  }

  function pickTag(next: string | null) {
    setTag(next)
    setNotice('')
  }

  function search(text: string) {
    setQuery(text)
    setNotice('')
    if (text.trim() === '') setFound(null)
  }

  const answer = found ?? all
  const tags = useMemo(() => countTags(all?.bookmarks ?? []), [all])
  const matching = useMemo(() => {
    const bookmarks = answer?.bookmarks ?? []
    return sortBookmarks(tag === null ? bookmarks : bookmarks.filter((bookmark) => hasTag(bookmark, tag)), sort)
  }, [answer, tag, sort])

  return (
    <div className="book">
      <header className="cover">
        <h1>buku</h1>
        <TagFlags tags={tags} picked={tag} onPick={pickTag} />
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
            onChange={(event) => search(event.target.value)}
          />
          <button type="button" className="primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            เพิ่มลิงก์
          </button>
        </div>
        {adding && <BookmarkForm onSave={add} onCancel={() => setAdding(false)} />}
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
              <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                {Object.entries(SORTS).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {answer && matching.length === 0 && (
          <p className="empty">
            {all?.bookmarks.length === 0
              ? 'ยังไม่มีลิงก์ กด "เพิ่มลิงก์" เพื่อเก็บลิงก์แรก'
              : tag === null
                ? 'ไม่มีลิงก์ที่ตรง ลองใช้คำสั้นลงหรือน้อยคำลง'
                : 'ไม่มีลิงก์ที่ตรงในแท็กนี้ กดแท็กที่เลือกไว้อีกครั้งเพื่อหาจากทุกแท็ก'}
          </p>
        )}
        <BookmarkList
          key={`${query} ${tag} ${sort}`}
          bookmarks={matching}
          onEdit={(bookmark, draft) => change(editBookmark(bookmark, draft), 'บันทึกลิงก์แล้ว')}
          onDelete={remove}
          onPickTag={pickTag}
        />
      </main>
    </div>
  )
}

/** Starts a request and returns how to give it up; an abandoned request reports nothing. */
function load(
  request: (signal: AbortSignal) => Promise<Answer>,
  onAnswer: (answer: Answer) => void,
  onProblem: (message: string) => void,
): () => void {
  const controller = new AbortController()
  request(controller.signal).then(
    (answer) => {
      onProblem('')
      onAnswer(answer)
    },
    (error: unknown) => {
      if (!controller.signal.aborted) onProblem(messageOf(error))
    },
  )
  return () => controller.abort()
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
