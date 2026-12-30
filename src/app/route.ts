import { useMemo, useSyncExternalStore } from 'react'

export type Route =
  | { view: 'home' | 'library' | 'search' }
  | { view: 'reading'; id: string }

/** Addresses after "#", so GitHub Pages always serves the same page and Back works. */
export const paths = {
  home: '#/',
  library: '#/library',
  search: '#/search',
  read: (id: string) => `#/read/${encodeURIComponent(id)}`,
}

export function parseHash(hash: string): Route {
  const [, view, id] = hash.split('/')
  if (view === 'library' || view === 'search') return { view }
  if (view === 'read' && id) {
    try {
      return { view: 'reading', id: decodeURIComponent(id) }
    } catch {
      return { view: 'library' }
    }
  }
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
