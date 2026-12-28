import { type FormEvent, useState } from 'react'
import { messageOf } from '../message.ts'
import { splitTags } from '../tag/names.ts'
import type { Draft } from './bookmark.ts'

const EMPTY: Draft = { url: '', title: '', tags: [], description: '' }

type Props = {
  /** What the fields hold at first. */
  start?: Draft
  /** The attempt to save `start` that failed. The form then opens by itself, so it leaves the focus alone. */
  failed?: { problem: string; fetchPage: boolean }
  /** A new bookmark can take its title and description from the page. */
  isNew: boolean
  /** Rejects with a message for the reader when the bookmark cannot be saved. */
  onSave: (draft: Draft, fetchPage: boolean) => Promise<void>
  onCancel: () => void
}

export function BookmarkForm({ start = EMPTY, failed, isNew, onSave, onCancel }: Props) {
  const [url, setUrl] = useState(start.url)
  const [title, setTitle] = useState(start.title)
  const [tags, setTags] = useState(start.tags.join(', '))
  const [description, setDescription] = useState(start.description)
  const [fetchPage, setFetchPage] = useState(failed?.fetchPage ?? isNew)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState(failed?.problem ?? '')

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setProblem('')
    try {
      await onSave({ url: url.trim(), title: title.trim(), tags: splitTags(tags), description: description.trim() }, fetchPage)
    } catch (error) {
      setProblem(messageOf(error))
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
          autoFocus={!failed}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>
      <label className="field">
        ชื่อ
        <input
          type="text"
          placeholder={fetchPage ? 'เว้นว่างไว้ จะใช้ชื่อจากหน้าเว็บ' : ''}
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
      {isNew && (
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
