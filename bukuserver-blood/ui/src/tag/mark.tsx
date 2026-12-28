import { colorOf } from './names.ts'

/** The small strip of a tag under a bookmark. */
export function TagMark({ tag, onPick }: { tag: string; onPick: () => void }) {
  return (
    <button type="button" className={`mark film-${colorOf(tag)}`} title={`ดูเฉพาะแท็ก ${tag}`} onClick={onPick}>
      {tag}
    </button>
  )
}
