import type { BookText } from './book'

/** Two pages open at once. How many words fit is only known after drawing them. */
export interface Spread {
  from: number
  /** First word of the next pages; null until measured. */
  to: number | null
  /** Where the pages before these ones started, to go back to exactly the same ones. */
  behind: number[]
  /** Words in the last full pages, to guess how far back to go when `behind` is empty. */
  size: number
  /** The pages that are leaving, while the leaf turns. */
  leaving: { from: number; to: number; forward: boolean } | null
}

/** Reading a little past the end is turning the page; further away is a jump. */
const NEAR = 40
/** Pages start with their paragraph if it began at most this many words before. */
const LEAD = 60

function paragraphStart(book: BookText, word: number): number {
  for (let i = word; i >= Math.max(0, word - LEAD); i--) if (book.brk[i] || i === 0) return i
  return word
}

export const openSpread = (book: BookText, word: number): Spread => ({
  from: paragraphStart(book, word),
  to: null,
  behind: [],
  size: 300,
  leaving: null,
})

/** The pages that hold a word: the same ones, or others if it is not there. */
export function follow(spread: Spread, word: number, book: BookText): Spread {
  const { from, to, behind, size } = spread
  if (word >= from && (to === null || word < to)) return spread
  const leaving = to === null ? null : { from, to, forward: word > from }
  if (to !== null && word >= to && word < to + NEAR)
    return { from: to, to: null, behind: [...behind, from], size, leaving }
  const known = behind.lastIndexOf(word)
  if (known >= 0) return { from: word, to: null, behind: behind.slice(0, known), size, leaving }
  return { ...openSpread(book, word), size, leaving }
}

/** First word of the pages before these ones, or null at the start of the book. */
export function wordBehind({ from, behind, size }: Spread, book: BookText): number | null {
  if (from === 0) return null
  const known = behind.at(-1)
  if (known !== undefined) return known
  const chapter = book.chapters.findLast((c) => c.start < from)?.start ?? 0
  return paragraphStart(book, Math.max(chapter, from - size))
}
