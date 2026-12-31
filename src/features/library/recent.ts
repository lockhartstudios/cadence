import type { Sort } from '../../core/settings'
import type { BookMeta } from '../../storage/library'
import type { SavedState } from '../../storage/userData'

const RECENT = 8

/** The unfinished book to continue, those read before, and those still to begin. */
export function homeBooks(library: BookMeta[], states: Record<string, SavedState>) {
  const opened = library
    .filter((book) => states[book.id]?.openedAt)
    .sort((a, b) => states[b.id]!.openedAt - states[a.id]!.openedAt)
  const current = opened.find((book) => !states[book.id]!.finished)
  const waiting = library
    .filter((book) => !states[book.id]?.openedAt && !states[book.id]?.finished)
    .sort((a, b) => b.addedAt - a.addedAt)
  return {
    current,
    recent: opened.filter((book) => book !== current).slice(0, RECENT),
    upNext: waiting.slice(0, RECENT),
  }
}

/** `books` comes sorted by title. Recent means last read, or added if never read. */
export function sortBooks(books: BookMeta[], states: Record<string, SavedState>, sort: Sort): BookMeta[] {
  if (sort === 'title') return books
  if (sort === 'author') return books.toSorted((a, b) => a.author.localeCompare(b.author))
  const used = ({ id, addedAt }: BookMeta) => Math.max(states[id]?.openedAt ?? 0, addedAt)
  return books.toSorted((a, b) => used(b) - used(a))
}

export const inLibrary = (books: BookMeta[], id: string): BookMeta | undefined =>
  books.find((book) => book.id === id || book.catalogId === id)
