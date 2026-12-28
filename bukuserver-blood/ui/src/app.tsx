import { PlusIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'
import { type Answer, addBookmark, deleteBookmark, editBookmark, searchBookmarks } from './bookmark/api.ts'
import type { Bookmark, Draft } from './bookmark/bookmark.ts'
import { changedFields } from './bookmark/compare.ts'
import { DeleteBookmark } from './bookmark/delete.tsx'
import { BookmarkForm } from './bookmark/form.tsx'
import { BookmarkRow, type Pending, PendingRow } from './bookmark/row.tsx'
import { SearchField } from './bookmark/search.tsx'
import { SORTS, sortBookmarks } from './bookmark/sort.ts'
import { useBookmarks } from './bookmark/use-bookmarks.ts'
import { messageOf } from './message.ts'
import { countTags, hasTag, UNTAGGED } from './tag/names.ts'
import { TagSidebar } from './tag/sidebar.tsx'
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
    if (change.query?.trim() === '') setFound(null)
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

  async function edit(original: Bookmark, draft: Draft) {
    const changes = changedFields(original, draft)
    if (Object.keys(changes).length > 0) {
      await editBookmark(original, changes)
      await refresh()
      toast.success('บันทึกแล้ว')
    }
    setOpen(null)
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

  return (
    <SidebarProvider>
      <TagSidebar
        tags={tags}
        total={all?.bookmarks.length ?? 0}
        picked={tag}
        onPick={(next) => show({ tag: next })}
        ms={answer?.ms}
      />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 border-b bg-background">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
            <SidebarTrigger className="md:hidden" />
            <SearchField query={query} onChange={(next) => show({ query: next })} />
            <Button onClick={() => setOpen({ name: 'add' })}>
              <PlusIcon data-icon="inline-start" />
              เพิ่มลิงก์
            </Button>
          </div>
        </header>
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-16">
          {trouble && (
            <Alert variant="destructive" className="mb-4">
              <AlertTitle>{trouble}</AlertTitle>
              <AlertDescription>กำลังลองใหม่{all && ' ระหว่างนี้รายการอาจไม่ใช่ล่าสุด'}</AlertDescription>
            </Alert>
          )}
          {answer && (
            <div className="flex items-center justify-between gap-4 px-2 pb-2">
              <h1 className="min-w-0 truncate text-sm font-medium">
                {tag === null ? 'ลิงก์ทั้งหมด' : tag === UNTAGGED ? 'ไม่มีแท็ก' : tag}
                <output className="ml-2 font-normal text-muted-foreground tabular-nums">
                  {rows.length.toLocaleString('th')}
                </output>
              </h1>
              <Select value={sort} onValueChange={(next) => isSort(next) && show({ sort: next })}>
                <SelectTrigger size="sm" aria-label="เรียงลำดับ">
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
          <ol className="divide-y border-y empty:hidden">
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
                onPickTag={(next) => show({ tag: next })}
              />
            ))}
          </ol>
          {left > 0 && (
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setShown(shown + STEP)}>
              แสดงอีก {Math.min(left, STEP)} ลิงก์
            </Button>
          )}
          {answer &&
            rows.length === 0 &&
            pending.length === 0 &&
            (all?.bookmarks.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>ยังไม่มีลิงก์</EmptyTitle>
                  <EmptyDescription>เพิ่มจากหน้านี้ หรือสั่ง buku -a ใน terminal</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button onClick={() => setOpen({ name: 'add' })}>เพิ่มลิงก์</Button>
                </EmptyContent>
              </Empty>
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>ไม่พบลิงก์ที่ตรง</EmptyTitle>
                  <EmptyDescription>
                    {tag === null ? 'ลองใช้คำที่สั้นลง หรือน้อยคำลง' : 'ตอนนี้หาเฉพาะในแท็กที่เลือกไว้'}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="outline" onClick={() => show(tag === null ? { query: '' } : { tag: null })}>
                    {tag === null ? 'ล้างคำค้นหา' : 'หาจากทุกแท็ก'}
                  </Button>
                </EmptyContent>
              </Empty>
            ))}
        </div>
      </SidebarInset>
      {open?.name === 'add' && <BookmarkForm isNew onSave={add} onClose={() => setOpen(null)} />}
      {open?.name === 'retry' && (
        <BookmarkForm
          isNew
          start={open.pending.draft}
          failed={open.pending}
          onSave={(draft, fetchPage) => add(draft, fetchPage, open.pending)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.name === 'edit' && (
        <BookmarkForm
          isNew={false}
          start={open.bookmark}
          onSave={(draft) => edit(open.bookmark, draft)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.name === 'delete' && (
        <DeleteBookmark bookmark={open.bookmark} onDelete={() => remove(open.bookmark)} onClose={() => setOpen(null)} />
      )}
      <Toaster />
    </SidebarProvider>
  )
}
