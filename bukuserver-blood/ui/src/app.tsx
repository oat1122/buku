import { PlusIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'
import { type Answer, addBookmark, deleteBookmark, editBookmark, searchBookmarks } from './bookmark/api.ts'
import { Blank } from './bookmark/blank.tsx'
import type { Bookmark, Draft } from './bookmark/bookmark.ts'
import { changedFields } from './bookmark/compare.ts'
import { DeleteBookmark } from './bookmark/delete.tsx'
import { BookmarkForm } from './bookmark/form.tsx'
import { BookmarkRow, type Pending, PendingRow } from './bookmark/row.tsx'
import { SearchField } from './bookmark/search.tsx'
import { SORTS, sortBookmarks } from './bookmark/sort.ts'
import { useBookmarks } from './bookmark/use-bookmarks.ts'
import { messageOf } from './message.ts'
import { Page } from './notebook.tsx'
import { countTags, hasTag, UNTAGGED } from './tag/names.ts'
import { TagSidebar } from './tag/sidebar.tsx'
import { turnPage } from './turn.ts'
import { isSort, readView, type View, viewSearch } from './view.ts'

const STEP = 50

/** The dialog on the page. It keeps the bookmark as it was on opening, whatever happens to the list behind it. */
type Open =
  | { name: 'add' }
  | { name: 'retry'; pending: Pending }
  | { name: 'edit'; bookmark: Bookmark }
  | { name: 'delete'; bookmark: Bookmark }

export function App() {
  const { all, fresh, trouble, refresh } = useBookmarks()
  const [view, setView] = useState(() => readView(location.search))
  const [found, setFound] = useState<Answer | null>(null)
  const [shown, setShown] = useState(STEP)
  const [open, setOpen] = useState<Open | null>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const lines = useRef<HTMLDivElement>(null)
  const { query, tag, sort } = view

  useEffect(() => {
    history.replaceState(null, '', `${location.pathname}${viewSearch(view)}`)
  }, [view])

  // Runs again when the bookmarks changed or the server is back, because the results may differ then.
  useEffect(() => {
    const words = query.split(/\s+/).filter((word) => word !== '')
    if (words.length === 0 || !all || trouble) return
    const controller = new AbortController()
    searchBookmarks(words, controller.signal).then(setFound, (error: unknown) => {
      if (!controller.signal.aborted) toast.error(messageOf(error))
    })
    return () => controller.abort()
  }, [query, all, trouble])

  function show(change: Partial<View>) {
    setView({ ...view, ...change })
    setShown(STEP)
    lines.current?.scrollTo(0, 0)
    if (change.query?.trim() === '') setFound(null)
  }

  /** Closes this dialog only: when its work ends late, the reader may be typing in another one. */
  function close(dialog: Open) {
    setOpen((now) => (now === dialog ? null : now))
  }

  /** Lets the reader go on at once; the row on top of the list tells how it went. */
  async function add(draft: Draft, fetchPage: boolean, replaced?: Pending) {
    const twin = all?.bookmarks.find(({ url }) => url === draft.url)
    if (twin) throw new Error(`มีลิงก์นี้อยู่แล้ว ชื่อ "${twin.title || twin.url}"`)
    const item: Pending = { draft, fetchPage, problem: '' }
    setPending((now) => [item, ...now.filter((other) => other !== replaced && other.draft.url !== draft.url)])
    setOpen(null)
    void send(item)
  }

  async function send(item: Pending) {
    try {
      await addBookmark(item.draft, item.fetchPage)
      await refresh()
      drop(item)
      toast.success('เพิ่มลิงก์แล้ว')
    } catch (error) {
      setPending((now) => now.map((other) => (other === item ? { ...item, problem: messageOf(error) } : other)))
    }
  }

  function drop(item: Pending) {
    setPending((now) => now.filter((other) => other !== item))
  }

  async function edit(dialog: Extract<Open, { name: 'edit' }>, draft: Draft) {
    const changes = changedFields(dialog.bookmark, draft)
    if (Object.keys(changes).length > 0) {
      await editBookmark(dialog.bookmark, changes)
      await refresh()
      toast.success('บันทึกแล้ว')
    }
    close(dialog)
  }

  async function remove(bookmark: Bookmark) {
    try {
      await deleteBookmark(bookmark)
      await refresh()
      toast.success('ลบลิงก์แล้ว')
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  const answer = found ?? all
  const tags = useMemo(() => countTags(all?.bookmarks ?? []), [all])
  const rows = useMemo(() => {
    const bookmarks = answer?.bookmarks ?? []
    return sortBookmarks(tag === null ? bookmarks : bookmarks.filter((bookmark) => hasTag(bookmark, tag)), sort)
  }, [answer, tag, sort])
  const left = rows.length - shown

  function turnTo(next: string | null) {
    if (next === tag) return
    const place = (name: string | null) => (name === null ? -1 : tags.findIndex((other) => other.tag === name))
    turnPage(place(next) > place(tag) ? 'forward' : 'back', () => show({ tag: next }))
  }

  return (
    <SidebarProvider className="mx-auto max-w-7xl gap-1 md:px-4">
      <TagSidebar
        tags={tags}
        total={all?.bookmarks.length ?? 0}
        picked={tag}
        onPick={turnTo}
        ms={answer?.ms}
      />
      <SidebarInset className="min-w-0 bg-transparent">
        <Page
          lines={lines}
          head={
            <>
              <div className="flex h-16 items-center gap-2 pr-2 md:pr-4">
                <div className="flex w-(--margin-width) shrink-0 justify-center">
                  <SidebarTrigger className="md:hidden" />
                </div>
                <SearchField query={query} onChange={(next) => show({ query: next })} />
                <Button onClick={() => setOpen({ name: 'add' })}>
                  <PlusIcon data-icon="inline-start" />
                  เพิ่มลิงก์
                </Button>
              </div>
              {trouble && (
                <div className="pr-2 pb-3 pl-[calc(var(--margin-width)+0.5rem)] md:pr-4">
                  <Alert variant="destructive">
                    <AlertTitle>{trouble}</AlertTitle>
                    <AlertDescription>กำลังลองใหม่{all && ' ระหว่างนี้รายการอาจไม่ใช่ล่าสุด'}</AlertDescription>
                  </Alert>
                </div>
              )}
            </>
          }
        >
          {answer && (
            <div className="flex h-16 items-end justify-between gap-4 pr-2 pl-[calc(var(--margin-width)+0.75rem)] md:pr-4 md:pl-[calc(var(--margin-width)+1rem)]">
              <h1 className="min-w-0 truncate leading-8 font-semibold">
                {tag === null ? 'ลิงก์ทั้งหมด' : tag === UNTAGGED ? 'ไม่มีแท็ก' : tag}
                <output className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">
                  {rows.length.toLocaleString('th')}
                </output>
              </h1>
              <Select value={sort} onValueChange={(next) => isSort(next) && show({ sort: next })}>
                <SelectTrigger size="sm" aria-label="เรียงลำดับ" className="mb-0.5 bg-background dark:bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="end">
                  {Object.entries(SORTS).map(([key, name]) => (
                    <SelectItem key={key} value={key}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <ol>
            {pending.map((item) => (
              <PendingRow
                key={item.draft.url}
                pending={item}
                onRetry={() => setOpen({ name: 'retry', pending: item })}
                onDrop={() => drop(item)}
              />
            ))}
            {rows.slice(0, shown).map((bookmark) => (
              <BookmarkRow
                key={bookmark.url}
                bookmark={bookmark}
                isFresh={fresh.has(bookmark.url)}
                onEdit={() => setOpen({ name: 'edit', bookmark })}
                onDelete={() => setOpen({ name: 'delete', bookmark })}
                onPickTag={turnTo}
              />
            ))}
          </ol>
          {left > 0 && (
            <div className="flex h-16 items-center pl-[calc(var(--margin-width)+0.5rem)]">
              <Button variant="outline" onClick={() => setShown(shown + STEP)}>
                แสดงอีก {Math.min(left, STEP)} ลิงก์
              </Button>
            </div>
          )}
          {answer && rows.length === 0 && pending.length === 0 && (
            <Blank
              {...(all?.bookmarks.length === 0
                ? {
                    title: 'หน้านี้ยังว่าง',
                    hint: 'เพิ่มลิงก์แรกจากที่นี่ หรือสั่ง buku -a ใน terminal',
                    action: 'เพิ่มลิงก์',
                    onAct: () => setOpen({ name: 'add' }),
                  }
                : tag === null
                  ? {
                      title: 'ไม่พบลิงก์ที่ตรง',
                      hint: 'ลองใช้คำที่สั้นลง หรือน้อยคำลง',
                      action: 'ล้างคำค้นหา',
                      onAct: () => show({ query: '' }),
                    }
                  : {
                      title: 'ไม่พบลิงก์ที่ตรง',
                      hint: 'ตอนนี้หาเฉพาะในแท็กที่เลือกไว้',
                      action: 'หาจากทุกแท็ก',
                      onAct: () => turnTo(null),
                    })}
            />
          )}
        </Page>
      </SidebarInset>
      {open?.name === 'add' && <BookmarkForm isNew onSave={add} onClose={() => close(open)} />}
      {open?.name === 'retry' && (
        <BookmarkForm
          isNew
          start={open.pending.draft}
          failed={open.pending}
          onSave={(draft, fetchPage) => add(draft, fetchPage, open.pending)}
          onClose={() => close(open)}
        />
      )}
      {open?.name === 'edit' && (
        <BookmarkForm
          isNew={false}
          start={open.bookmark}
          onSave={(draft) => edit(open, draft)}
          onClose={() => close(open)}
        />
      )}
      {open?.name === 'delete' && (
        <DeleteBookmark bookmark={open.bookmark} onDelete={() => remove(open.bookmark)} onClose={() => close(open)} />
      )}
      <Toaster />
    </SidebarProvider>
  )
}
