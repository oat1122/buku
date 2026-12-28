import { type FormEvent, useState } from 'react'
import { splitTags } from '../tag/names.ts'
import type { Bookmark, Draft } from './bookmark.ts'

type Props = {
  /** The bookmark to edit; absent when adding one. */
  bookmark?: Bookmark
  /** Resolves when the change is stored and rejects with a message for the reader. */
  onSave: (draft: Draft, fetchPage: boolean) => Promise<void>
  onCancel: () => void
}

export function BookmarkForm({ bookmark, onSave, onCancel }: Props) {
  const [url, setUrl] = useState(bookmark?.url ?? '')
  const [title, setTitle] = useState(bookmark?.title ?? '')
  const [tags, setTags] = useState(bookmark?.tags.join(', ') ?? '')
  const [description, setDescription] = useState(bookmark?.description ?? '')
  const [fetchPage, setFetchPage] = useState(true)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setProblem('')
    try {
      await onSave({ url: url.trim(), title: title.trim(), tags: splitTags(tags), description: description.trim() }, fetchPage)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error))
      setSaving(false)
    }
  }

  return (
    <form className="form" onSubmit={save}>
      <label className="field">
        ลิงก์
        <input
          type="text"
          inputMode="url"
          required
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- the form opens on a click, so the focus follows the reader
          autoFocus
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>
      <label className="field">
        ชื่อ
        <input
          type="text"
          placeholder={!bookmark && fetchPage ? 'เว้นว่างไว้ จะใช้ชื่อจากหน้าเว็บ' : ''}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label className="field">
        แท็ก คั่นด้วยจุลภาค
        <input type="text" value={tags} onChange={(event) => setTags(event.target.value)} />
      </label>
      <label className="field">
        คำอธิบาย
        <textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {!bookmark && (
        <label className="check">
          <input type="checkbox" checked={fetchPage} onChange={(event) => setFetchPage(event.target.checked)} />
          ดึงชื่อและคำอธิบายจากหน้าเว็บ
        </label>
      )}
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'กำลังบันทึก' : 'บันทึกลิงก์'}
        </button>
        <button type="button" onClick={onCancel}>
          ยกเลิก
        </button>
      </div>
    </form>
  )
}
