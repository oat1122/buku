import { useState } from 'react'
import { TagMark } from '../tag/mark.tsx'
import { type Bookmark, type Draft, hostOf, isWebAddress } from './bookmark.ts'
import { BookmarkForm } from './form.tsx'

type Mode = 'show' | 'edit' | 'confirm-delete' | 'deleting'

type Props = {
  bookmark: Bookmark
  onEdit: (draft: Draft) => Promise<void>
  onDelete: () => Promise<void>
  onPickTag: (tag: string) => void
}

export function BookmarkRow({ bookmark, onEdit, onDelete, onPickTag }: Props) {
  const [mode, setMode] = useState<Mode>('show')

  async function save(draft: Draft) {
    await onEdit(draft)
    setMode('show')
  }

  // A second click must not reach the server: by then the id belongs to the next bookmark.
  async function remove() {
    setMode('deleting')
    await onDelete()
    setMode('show')
  }

  if (mode === 'edit') {
    return (
      <li className="row">
        <BookmarkForm bookmark={bookmark} onSave={save} onCancel={() => setMode('show')} />
      </li>
    )
  }

  const { url, title, tags, description } = bookmark
  const name = title || url
  return (
    <li className="row">
      <h2>
        {isWebAddress(url) ? (
          <a href={url} rel="noreferrer">
            {name}
          </a>
        ) : (
          name
        )}
      </h2>
      <p className="host">{hostOf(url) || url}</p>
      {description && <p className="description">{description}</p>}
      <div className="marks">
        {tags.map((tag) => (
          <TagMark key={tag} tag={tag} onPick={() => onPickTag(tag)} />
        ))}
      </div>
      {mode !== 'show' ? (
        <div className="actions">
          <span>ลบลิงก์นี้ใช่ไหม</span>
          <button type="button" className="danger" disabled={mode === 'deleting'} onClick={remove}>
            ลบลิงก์
          </button>
          <button type="button" disabled={mode === 'deleting'} onClick={() => setMode('show')}>
            เก็บไว้
          </button>
        </div>
      ) : (
        <div className="actions">
          <button type="button" aria-label={`แก้ไข ${name}`} onClick={() => setMode('edit')}>
            แก้ไข
          </button>
          <button type="button" aria-label={`ลบ ${name}`} onClick={() => setMode('confirm-delete')}>
            ลบ
          </button>
        </div>
      )}
    </li>
  )
}
