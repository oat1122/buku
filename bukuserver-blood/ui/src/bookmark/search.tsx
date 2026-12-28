import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Kbd } from '@/components/ui/kbd'

type Props = { query: string; onChange: (query: string) => void }

/** The search field, which the "/" key reaches from anywhere on the page. */
export function SearchField({ query, onChange }: Props) {
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function reach(event: KeyboardEvent) {
      // The place of the key, because the Thai layout types another letter there.
      if (event.code !== 'Slash' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof Element && event.target.closest('input, textarea, [role=dialog], [role=alertdialog]')) return
      event.preventDefault()
      field.current?.focus()
    }
    document.addEventListener('keydown', reach)
    return () => document.removeEventListener('keydown', reach)
  }, [])

  return (
    <InputGroup className="flex-1">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        ref={field}
        type="search"
        aria-label="ค้นหาลิงก์"
        placeholder="ค้นหา"
        className="[&::-webkit-search-cancel-button]:hidden"
        value={query}
        onChange={(event) => onChange(event.target.value)}
      />
      <InputGroupAddon align="inline-end">
        {query === '' ? (
          <Kbd className="max-md:hidden">/</Kbd>
        ) : (
          <InputGroupButton size="icon-xs" aria-label="ล้างคำค้นหา" onClick={() => onChange('')}>
            <XIcon />
          </InputGroupButton>
        )}
      </InputGroupAddon>
    </InputGroup>
  )
}
