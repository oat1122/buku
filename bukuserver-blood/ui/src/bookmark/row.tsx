import { useState } from 'react'
import { TagMark } from '../tag/mark.tsx'
import { type Bookmark, type Draft, hostOf, isWebAddress } from './bookmark.ts'
import { changedFields } from './compare.ts'
import { BookmarkForm } from './form.tsx'

type Mode =
  | { name: 'show' | 'confirm-delete' | 'deleting' }
  /** `original` is what the form started with; the bookmark itself may change meanwhile. */
  | { name: 'edit'; original: Bookmark }

type Props = {
  bookmark: Bookmark
  /** Whether it was changed a moment ago. */
  isFresh: boolean
  onEditing: (isEditing: boolean) => void
  onEdit: (changes: Partial<Draft>) => Promise<void>
  onDelete: () => Promise<void>
  onPickTag: (tag: string) => void
}

export function BookmarkRow({ bookmark, isFresh, onEditing, onEdit, onDelete, onPickTag }: Props) {
  const [mode, setMode] = useState<Mode>({ name: 'show' })

  function startEditing() {
    setMode({ name: 'edit', original: bookmark })
    onEditing(true)
  }

  function stopEditing() {
    setMode({ name: 'show' })
    onEditing(false)
  }

  // A second click must not reach the server: by then the id belongs to the next bookmark.
  async function remove() {
    setMode({ name: 'deleting' })
    await onDelete()
    setMode({ name: 'show' })
  }

  if (mode.name === 'edit') {
    const { original } = mode
    return (
      <li className="row">
        <BookmarkForm
          start={original}
          isNew={false}
          onSave={async (draft) => {
            await onEdit(changedFields(original, draft))
            stopEditing()
          }}
          onCancel={stopEditing}
        />
      </li>
    )
  }

  const { url, title, tags, description } = bookmark
  const name = title || url
  return (
    <li className={isFresh ? 'row is-fresh' : 'row'}>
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
      {mode.name === 'show' ? (
        <div className="actions">
          <button type="button" aria-label={`แก้ไข ${name}`} onClick={startEditing}>
            แก้ไข
          </button>
          <button type="button" aria-label={`ลบ ${name}`} onClick={() => setMode({ name: 'confirm-delete' })}>
            ลบ
          </button>
        </div>
      ) : (
        <div className="actions">
          <span>ลบลิงก์นี้ใช่ไหม</span>
          <button type="button" className="danger" disabled={mode.name === 'deleting'} onClick={remove}>
            ลบลิงก์
          </button>
          <button type="button" disabled={mode.name === 'deleting'} onClick={() => setMode({ name: 'show' })}>
            เก็บไว้
          </button>
        </div>
      )}
    </li>
  )
}
