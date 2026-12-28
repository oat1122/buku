import { PencilIcon, Trash2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { type Bookmark, type Draft, hostOf, isWebAddress } from './bookmark.ts'

// Every line is 2rem high, so that the text stands on the lines of the page.
const ROW = 'grid grid-cols-[var(--margin-width)_minmax(0,1fr)_auto] pr-2 text-sm leading-8 md:pr-4'
const TEXT = 'min-w-0 pl-3 md:pl-4'

type Props = {
  bookmark: Bookmark
  /** Whether it was changed a moment ago. */
  isFresh: boolean
  onEdit: () => void
  onDelete: () => void
  onPickTag: (tag: string) => void
}

export function BookmarkRow({ bookmark, isFresh, onEdit, onDelete, onPickTag }: Props) {
  const { id, url, title, tags, description } = bookmark
  const name = title || url

  return (
    <li
      className={cn(
        ROW,
        'transition-colors duration-700 @2xl:grid-cols-[var(--margin-width)_minmax(0,1fr)_minmax(0,15rem)_auto]',
        isFresh && 'bg-foreground/8',
      )}
    >
      <span
        title={`เลขที่ใน buku เช่น buku -o ${id}`}
        className="pr-2 text-right text-xs leading-8 text-muted-foreground tabular-nums md:pr-3"
      >
        {id}
      </span>
      <div className={TEXT}>
        <h2 className="truncate font-medium">
          {isWebAddress(url) ? (
            <a href={url} rel="noreferrer" className="underline-offset-4 hover:underline">
              {name}
            </a>
          ) : (
            name
          )}
        </h2>
        <div className="text-muted-foreground @md:flex @md:gap-4">
          <p className="truncate @md:max-w-1/2 @md:shrink-0">{hostOf(url) || url}</p>
          {description && (
            <p title={description} className="min-w-0 truncate">
              {description}
            </p>
          )}
        </div>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap content-start gap-x-1 pl-3 md:pl-4 @max-2xl:order-last @max-2xl:col-span-2 @max-2xl:col-start-2 @2xl:justify-end">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" asChild>
              <button type="button" title={`ดูแท็ก ${tag}`} className="my-1.5 max-w-full" onClick={() => onPickTag(tag)}>
                <span className="truncate">{tag}</span>
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div className="col-start-3 flex h-8 items-center pl-2 text-muted-foreground @2xl:col-start-4">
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
      <div className={cn(TEXT, 'col-start-2')}>
        <h2 className="truncate font-medium">{draft.title || draft.url}</h2>
        {problem === '' ? (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Spinner aria-label="กำลังเพิ่ม" className="size-3.5" />
            กำลังเพิ่ม
          </p>
        ) : (
          <p title={problem} className="truncate text-destructive">
            ยังไม่ได้เพิ่ม: {problem}
          </p>
        )}
      </div>
      {problem !== '' && (
        <div className="flex h-8 items-center gap-1 pl-2">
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
