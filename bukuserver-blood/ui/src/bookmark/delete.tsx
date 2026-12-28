import { type MouseEvent, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { Bookmark } from './bookmark.ts'

type Props = { bookmark: Bookmark; onDelete: () => Promise<void>; onClose: () => void }

export function DeleteBookmark({ bookmark, onDelete, onClose }: Props) {
  const [deleting, setDeleting] = useState(false)
  const started = useRef(false)

  // A second click must not reach the server, not even before the button is disabled:
  // by then the id belongs to another bookmark.
  async function remove(event: MouseEvent) {
    event.preventDefault()
    if (started.current) return
    started.current = true
    setDeleting(true)
    await onDelete()
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(isOpen) => isOpen || onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>ลบลิงก์นี้ไหม</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {bookmark.title || bookmark.url} จะถูกลบออกจาก buku และเรียกคืนไม่ได้
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={deleting} onClick={remove}>
            ลบลิงก์
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
