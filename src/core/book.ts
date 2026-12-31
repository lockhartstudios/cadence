export interface Chapter {
  title: string
  /** Index of the first word. */
  start: number
  /** Nesting level in the table of contents, 0 at the top. */
  depth?: number
}

export const ITALIC = 1
export const BOLD = 2

/** Text ready to read. Word indexes are what progress and highlights are saved against. */
export interface BookText {
  words: string[]
  /** Sorted by `start`; the first one always starts at word 0. */
  chapters: Chapter[]
  /** Word index → tag of the block that starts there (`p`, `h2`, `li`…). */
  brk: Record<number, string>
  /** Word index → ITALIC and BOLD flags. */
  fmt: Record<number, number>
}

/** What some files say about themselves. */
export interface BookDetails {
  language?: string
  about?: string
  genre?: string
  year?: number
}

export interface ParsedBook extends BookText, BookDetails {
  title: string
  author: string
  /** Images that may be the cover, best guess first. */
  covers: Blob[]
}

/** Sorts chapters and makes sure the start of the book belongs to one. */
export function normalizeChapters(chapters: Chapter[]): Chapter[] {
  const sorted = [...chapters].sort((a, b) => a.start - b.start)
  if (!sorted.length || sorted[0]!.start > 0) sorted.unshift({ title: 'Beginning', start: 0 })
  return sorted
}
