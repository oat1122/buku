import { SORTS, type Sort } from './bookmark/sort.ts'

/** What the reader is looking at. It is kept in the address, so going back or reloading returns to it. */
export type View = {
  query: string
  /** `UNTAGGED` for the bookmarks without tags, `null` for all. */
  tag: string | null
  sort: Sort
}

export function readView(search: string): View {
  const params = new URLSearchParams(search)
  const sort = params.get('sort') ?? ''
  return { query: params.get('q') ?? '', tag: params.get('tag'), sort: isSort(sort) ? sort : 'newest' }
}

/** The part of the address from "?" on, empty for the view that the page starts with. */
export function viewSearch({ query, tag, sort }: View): string {
  const params = new URLSearchParams()
  if (query !== '') params.set('q', query)
  if (tag !== null) params.set('tag', tag)
  if (sort !== 'newest') params.set('sort', sort)
  return params.size > 0 ? `?${params}` : ''
}

export function isSort(name: string): name is Sort {
  return Object.hasOwn(SORTS, name)
}
