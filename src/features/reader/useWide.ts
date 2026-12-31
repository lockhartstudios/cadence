import { useSyncExternalStore } from 'react'

/** Room for two pages; the same as the `wide:` variant in index.css. */
const WIDE = '(min-width: 900px) and (min-height: 560px)'

function subscribe(listener: () => void) {
  const query = matchMedia(WIDE)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

export const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(WIDE).matches)
