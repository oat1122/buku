import { type CSSProperties, useState } from 'react'
import { colorOf, type TagCount, UNTAGGED } from './names.ts'

const SHOWN_AT_FIRST = 14

type Props = {
  tags: TagCount[]
  picked: string | null
  onPick: (tag: string | null) => void
}

/** The strips that stick out of the page: the more bookmarks a tag has, the longer its strip. */
export function TagFlags({ tags, picked, onPick }: Props) {
  const [showsAll, setShowsAll] = useState(false)
  const most = tags[0]?.count ?? 1
  const visible = tags.filter(({ tag }, place) => showsAll || place < SHOWN_AT_FIRST || tag === picked)

  return (
    <nav className="flags" aria-label="แท็ก">
      {visible.map(({ tag, count }) => (
        <button
          key={tag}
          type="button"
          className={tag === UNTAGGED ? 'flag film-none' : `flag film-${colorOf(tag)}`}
          style={{ '--share': count / most } as CSSProperties}
          aria-pressed={tag === picked}
          onClick={() => onPick(tag === picked ? null : tag)}
        >
          <span className="flag-name">{tag === UNTAGGED ? 'ไม่มีแท็ก' : tag}</span>
          <span className="flag-count">{count.toLocaleString('th')}</span>
        </button>
      ))}
      {tags.length > SHOWN_AT_FIRST && (
        <button type="button" className="flags-toggle" aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}>
          {showsAll ? 'แสดงเฉพาะแท็กที่ใช้บ่อย' : `แสดงแท็กทั้งหมด ${tags.length.toLocaleString('th')} แท็ก`}
        </button>
      )}
    </nav>
  )
}
