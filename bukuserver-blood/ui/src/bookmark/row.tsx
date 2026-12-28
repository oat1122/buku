import { PencilIcon, Trash2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { type Bookmark, type Draft, hostOf, isWebAddress } from './bookmark.ts'

const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 px-2 py-3'

type Props = {
  bookmark: Bookmark
  /** Whether it was changed a moment ago. */
  isFresh: boolean
  onEdit: () => void
  onDelete: () => void
  onPickTag: (tag: string) => void
}

export function BookmarkRow({ bookmark, isFresh, onEdit, onDelete, onPickTag }: Props) {
  const { url, title, tags, description } = bookmark
  const name = title || url

  return (
    <li
      className={cn(
        ROW,
        'transition-colors duration-700 md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto]',
        isFresh && 'bg-muted',
      )}
    >
      <div className="min-w-0 text-sm">
        <h2 className="truncate font-medium">
          {isWebAddress(url) ? (
            <a href={url} rel="noreferrer" className="underline-offset-4 hover:underline">
              {name}
            </a>
          ) : (
            name
          )}
        </h2>
        <p className="truncate text-muted-foreground">{hostOf(url) || url}</p>
        {description && <p className="mt-1 line-clamp-2 text-muted-foreground">{description}</p>}
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap content-start gap-1 max-md:order-last max-md:col-span-full md:justify-end">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" asChild>
              <button type="button" title={`ดูแท็ก ${tag}`} className="max-w-full hover:bg-accent" onClick={() => onPickTag(tag)}>
                <span className="truncate">{tag}</span>
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div className="col-start-2 flex text-muted-foreground md:col-start-3">
        <Button variant="ghost" size="icon-sm" title="แก้ไข" aria-label={`แก้ไข ${name}`} onClick={onEdit}>
          <PencilIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" title="ลบ" aria-label={`ลบ ${name}`} onClick={onDelete}>
          <Trash2Icon />
        </Button>
      </div>
    </li>
  )
}

/** A new bookmark on its way to the server, which may take a while when it fetches the page. */
export type Pending = {
  draft: Draft
  fetchPage: boolean
  /** Why it could not be saved; empty while it is on its way. */
  problem: string
}

type PendingProps = { pending: Pending; onRetry: () => void; onDrop: () => void }

export function PendingRow({ pending: { draft, problem }, onRetry, onDrop }: PendingProps) {
  return (
    <li className={ROW}>
      <div className="min-w-0 text-sm">
        <h2 className="truncate font-medium">{draft.title || draft.url}</h2>
        {problem === '' ? (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Spinner aria-label="กำลังเพิ่ม" className="size-3.5" />
            กำลังเพิ่ม
          </p>
        ) : (
          <p className="text-destructive">ยังไม่ได้เพิ่ม: {problem}</p>
        )}
      </div>
      {problem !== '' && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onRetry}>
            แก้แล้วลองใหม่
          </Button>
          <Button variant="ghost" size="sm" onClick={onDrop}>
            ทิ้ง
          </Button>
        </div>
      )}
    </li>
  )
}
