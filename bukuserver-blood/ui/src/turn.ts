import { flushSync } from 'react-dom'

/** Which way the sheet goes: `forward` to a tag further down the index, `back` to one above it. */
export type Turn = 'forward' | 'back'

/**
 * Shows the change as a turning sheet of the notebook, drawn by the rules at the end of index.css.
 * Browsers without view transitions, and readers who asked for less motion, get the change at once.
 */
export function turnPage(turn: Turn, change: () => void) {
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  const root = document.documentElement
  root.dataset.turn = turn
  const transition = document.startViewTransition(() => flushSync(change))
  latest = transition
  // A second click cuts the running turn short: `ready` fails, and the end must not take the direction from the new one.
  transition.ready.catch(() => undefined)
  const turning = new AbortController()
  addEventListener('click', (event) => passOn(event, transition), { signal: turning.signal })
  void transition.finished.finally(() => {
    turning.abort()
    if (latest === transition) delete root.dataset.turn
  })
}

let latest: ViewTransition | undefined

/** The browser gives clicks on a turning sheet to the whole document. This ends the turn and repeats them on the page. */
function passOn({ target, clientX, clientY }: MouseEvent, transition: ViewTransition) {
  if (target !== document.documentElement) return
  transition.skipTransition()
  void transition.finished.then(() => {
    const hit = document.elementFromPoint(clientX, clientY)
    if (!(hit instanceof HTMLElement)) return
    hit.focus()
    hit.click()
  })
}
