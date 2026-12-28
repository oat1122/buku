import { type FormEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { messageOf } from '../message.ts'
import { splitTags } from '../tag/names.ts'
import type { Draft } from './bookmark.ts'

const EMPTY: Draft = { url: '', title: '', tags: [], description: '' }

type Props = {
  /** What the fields hold at first. */
  start?: Draft
  /** The attempt to save `start` that failed. */
  failed?: { problem: string; fetchPage: boolean }
  /** A new bookmark can take its title and description from the page. */
  isNew: boolean
  /** Rejects with a message for the reader when the bookmark cannot be saved. */
  onSave: (draft: Draft, fetchPage: boolean) => Promise<void>
  onClose: () => void
}

export function BookmarkForm({ start = EMPTY, failed, isNew, onSave, onClose }: Props) {
  const [url, setUrl] = useState(start.url)
  const [title, setTitle] = useState(start.title)
  const [tags, setTags] = useState(start.tags.join(', '))
  const [description, setDescription] = useState(start.description)
  const [fetchPage, setFetchPage] = useState(failed?.fetchPage ?? isNew)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState(failed?.problem ?? '')
  const isTouched =
    url !== start.url || title !== start.title || tags !== start.tags.join(', ') || description !== start.description

  // A stray click or Escape must not throw away what was typed.
  function keepTyped(event: Event) {
    if (isTouched) event.preventDefault()
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setProblem('')
    try {
      await onSave({ url: url.trim(), title: title.trim(), tags: splitTags(tags), description: description.trim() }, fetchPage)
    } catch (error) {
      setProblem(messageOf(error))
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => isOpen || onClose()}>
      <DialogContent
        className="sm:max-w-md"
        aria-describedby={undefined}
        onEscapeKeyDown={keepTyped}
        onInteractOutside={keepTyped}
      >
        <DialogHeader>
          <DialogTitle>{isNew ? 'เพิ่มลิงก์' : 'แก้ไขลิงก์'}</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={save}>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="url">ที่อยู่เว็บ</FieldLabel>
              <Input
                id="url"
                inputMode="url"
                placeholder="https://"
                required
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="title">ชื่อ</FieldLabel>
              <Input
                id="title"
                placeholder={fetchPage ? 'เว้นว่างเพื่อใช้ชื่อจากหน้าเว็บ' : ''}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tags">แท็ก</FieldLabel>
              <Input
                id="tags"
                aria-describedby="tags-help"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
              />
              <FieldDescription id="tags-help">คั่นแต่ละแท็กด้วยจุลภาค</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="description">คำอธิบาย</FieldLabel>
              <Textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} />
            </Field>
            {isNew && (
              <Field orientation="horizontal">
                <Checkbox id="fetch" checked={fetchPage} onCheckedChange={(checked) => setFetchPage(checked === true)} />
                <FieldLabel htmlFor="fetch" className="font-normal">
                  ดึงชื่อและคำอธิบายจากหน้าเว็บ
                </FieldLabel>
              </Field>
            )}
            {problem && <FieldError>{problem}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Spinner aria-label="กำลังบันทึก" />}
              {isNew ? 'เพิ่มลิงก์' : 'บันทึก'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
