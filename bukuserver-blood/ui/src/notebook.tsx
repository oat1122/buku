import type { ReactNode, Ref } from 'react'

const RINGS = Array.from({ length: 12 }, (_, place) => place)

/** The width of the page margin, where the numbers stand. The rows of the list use it too. */
const MARGIN = '[--margin-width:2.75rem] md:[--margin-width:4rem]'
const MARGIN_LINE =
  'relative before:pointer-events-none before:absolute before:inset-y-0 before:left-(--margin-width) before:w-px before:bg-margin'
/** A line every 2rem, just below the letters of a text with `leading-8`. */
const RULED =
  'bg-[linear-gradient(transparent_calc(100%-1px),var(--rule)_0)] bg-size-[100%_2rem] bg-position-[0_-5px]'

/** The wire that holds the two pages together, centered on the right edge of its parent. */
export function Rings() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-10 -right-4.5 z-20 flex w-8 flex-col items-center justify-between [view-transition-name:rings]">
      {RINGS.map((place) => (
        <span
          key={place}
          className="relative h-1 w-6 rounded-full bg-ring before:absolute before:-top-0.5 before:-left-1 before:-z-10 before:size-2 before:rounded-full before:bg-desk after:absolute after:-top-0.5 after:-right-1 after:-z-10 after:size-2 after:rounded-full after:bg-desk"
        />
      ))}
    </div>
  )
}

type PageProps = {
  head: ReactNode
  /** The part that scrolls. */
  lines: Ref<HTMLDivElement>
  children: ReactNode
}

/**
 * The ruled right page. The lines scroll inside it, so that the whole sheet can turn at once.
 * Everything in `children` must be a multiple of 2rem high to stay on the lines.
 */
export function Page({ head, lines, children }: PageProps) {
  return (
    <div className="h-dvh md:py-4">
      <div
        className={`${MARGIN} ${MARGIN_LINE} flex h-full flex-col overflow-hidden bg-background [view-transition-name:page] md:rounded-l-sm md:rounded-r-xl md:border`}
      >
        <header className="border-b-3 border-double">{head}</header>
        <div ref={lines} className="flex-1 overflow-y-auto overscroll-contain">
          <div className={`@container min-h-full pb-8 ${RULED}`}>{children}</div>
        </div>
      </div>
    </div>
  )
}
