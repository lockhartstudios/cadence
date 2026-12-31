import type { SavedState } from '../../storage/userData'
import type { BookMeta } from '../../storage/library'

const RECENT = 6

/** The book read most recently, among those on this device. */
export function lastOpened(books: Record<string, SavedState>): string | null {
  let last: string | null = null
  for (const [id, state] of Object.entries(books)) {
    if (state.waiting || !state.openedAt) continue
    if (!last || state.openedAt > books[last]!.openedAt) last = id
  }
  return last
}

/** The unfinished book to continue, and the others read before. */
export function homeBooks(library: BookMeta[], states: Record<string, SavedState>) {
  const opened = library
    .filter((book) => states[book.id]?.openedAt)
    .sort((a, b) => states[b.id]!.openedAt - states[a.id]!.openedAt)
  const current = opened.find((book) => !states[book.id]!.finished)
  return { current, recent: opened.filter((book) => book !== current).slice(0, RECENT) }
}
