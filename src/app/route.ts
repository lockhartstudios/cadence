import { useMemo, useSyncExternalStore } from 'react'

export type Route =
  | { view: 'home' | 'discover' | 'library' | 'search' | 'goals' }
  /** Highlights of one book, or of all of them. */
  | { view: 'highlights'; id?: string }
  /** Details of a book of the library, or of a classic. */
  | { view: 'book'; id: string }
  | { view: 'reading'; id: string }

/** Addresses after "#", so GitHub Pages always serves the same page and Back works. */
export const paths = {
  home: '#/',
  discover: '#/discover',
  library: '#/library',
  search: '#/search',
  goals: '#/goals',
  highlights: (id?: string) => (id ? `#/highlights/${encodeURIComponent(id)}` : '#/highlights'),
  book: (id: string) => `#/book/${encodeURIComponent(id)}`,
  read: (id: string) => `#/read/${encodeURIComponent(id)}`,
}

export function parseHash(hash: string): Route {
  const [, view, code] = hash.split('/')
  let id: string | undefined
  try {
    id = code && decodeURIComponent(code)
  } catch {
    return { view: 'library' }
  }
  if (view === 'library' || view === 'search' || view === 'discover' || view === 'goals') return { view }
  if (view === 'highlights') return id ? { view, id } : { view }
  if (view === 'read' && id) return { view: 'reading', id }
  if (view === 'book' && id) return { view, id }
  return { view: 'home' }
}

const subscribe = (listener: () => void) => {
  addEventListener('hashchange', listener)
  return () => removeEventListener('hashchange', listener)
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  return useMemo(() => parseHash(hash), [hash])
}

export const goTo = (path: string): void => {
  location.hash = path
}

/** How many screens of the app are behind this one. Kept in the history, so it survives a reload. */
let depth = 0

/** Runs once when the app opens. */
export function watchDepth(): () => void {
  const note = () => {
    const known = (history.state as { depth?: number } | null)?.depth
    if (known === undefined) history.replaceState({ depth: ++depth }, '')
    else depth = known
  }
  const first = (history.state as { depth?: number } | null)?.depth
  if (first === undefined) history.replaceState({ depth: 0 }, '')
  depth = first ?? 0
  addEventListener('hashchange', note)
  return () => removeEventListener('hashchange', note)
}

/** Like the iPhone's back button. Opened straight from a link, there is nothing behind: go to `parent`. */
export function goBack(parent: string): void {
  if (depth > 0) history.back()
  else goTo(parent)
}
