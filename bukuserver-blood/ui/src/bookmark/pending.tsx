import type { Draft } from './bookmark.ts'
import { BookmarkForm } from './form.tsx'

/** A new bookmark on its way to the server, which may take a while when it fetches the page. */
export type Pending = {
  draft: Draft
  fetchPage: boolean
  /** Why it could not be saved; empty while it is on its way. */
  problem: string
}

type Props = {
  pending: Pending
  onSave: (draft: Draft, fetchPage: boolean) => Promise<void>
  onDrop: () => void
}

export function PendingRow({ pending: { draft, fetchPage, problem }, onSave, onDrop }: Props) {
  if (problem !== '') {
    return (
      <li className="row">
        <BookmarkForm start={draft} failed={{ problem, fetchPage }} isNew onSave={onSave} onCancel={onDrop} />
      </li>
    )
  }
  return (
    <li className="row is-pending">
      <h2>{draft.title || draft.url}</h2>
      <p className="host">กำลังบันทึก ทำอย่างอื่นต่อได้เลย</p>
    </li>
  )
}
