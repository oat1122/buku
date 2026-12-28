import { useState } from 'react'
import type { Bookmark, Draft } from './bookmark.ts'
import { BookmarkRow } from './row.tsx'

const STEP = 30

type Props = {
  bookmarks: Bookmark[]
  onEdit: (bookmark: Bookmark, draft: Draft) => Promise<void>
  onDelete: (bookmark: Bookmark) => Promise<void>
  onPickTag: (tag: string) => void
}

export function BookmarkList({ bookmarks, onEdit, onDelete, onPickTag }: Props) {
  const [shown, setShown] = useState(STEP)
  const left = bookmarks.length - shown

  return (
    <>
      <ol className="list">
        {bookmarks.slice(0, shown).map((bookmark) => (
          <BookmarkRow
            key={`${bookmark.id} ${bookmark.url}`}
            bookmark={bookmark}
            onEdit={(draft) => onEdit(bookmark, draft)}
            onDelete={() => onDelete(bookmark)}
            onPickTag={onPickTag}
          />
        ))}
      </ol>
      {left > 0 && (
        <button type="button" className="more" onClick={() => setShown(shown + STEP)}>
          แสดงอีก {Math.min(left, STEP)} จากที่เหลือ {left.toLocaleString('th')} ลิงก์
        </button>
      )}
    </>
  )
}
