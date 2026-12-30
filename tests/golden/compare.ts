import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { normalizeChapters, type BookText, type Chapter } from '../../src/core/book'

export interface Golden {
  words: string[]
  chapters: Chapter[]
  brk: Record<number, string>
  fmt: Record<number, number>
  delays: number[]
  focus: number[]
}

export const golden = JSON.parse(readFileSync(join(import.meta.dirname, 'legacy.json'), 'utf8')) as Record<
  'epub3-rich.epub' | 'epub2-ncx.epub' | 'spanish.epub' | 'outline.pdf' | 'plain.txt',
  Golden
> & { 'long.epub': { wordCount: number; sha256: string } }

type Text = Pick<BookText, 'words' | 'chapters' | 'brk' | 'fmt'>

/** Same shape for both apps: tidy chapters, and no marks after the last word. */
export function comparable({ words, chapters, brk, fmt }: Text) {
  const inside = <T>(marks: Record<number, T>) =>
    Object.fromEntries(Object.entries(marks).filter(([n]) => +n < words.length))
  return {
    words,
    chapters: normalizeChapters(chapters).map((c) => ({ title: c.title.trim(), start: c.start })),
    brk: inside(brk),
    fmt: inside(fmt),
  }
}

/**
 * The same book measured in letters instead of words. Two results are equal here when they only
 * differ in how punctuation is grouped into words.
 */
export function byLetters(text: Text) {
  const { words, chapters, brk, fmt } = comparable(text)
  const at = [0]
  for (const word of words) at.push(at.at(-1)! + word.length)
  const move = <T>(marks: Record<string, T>) =>
    Object.fromEntries(Object.entries(marks).map(([n, value]) => [at[+n], value]))
  return {
    letters: words.join(''),
    chapters: chapters.map((c) => ({ ...c, start: at[c.start] })),
    brk: move(brk),
    fmt: move(fmt),
  }
}

/** The long book is stored as a hash of what the original app produced. */
export const hash = ({ words, chapters, brk, fmt }: Text) =>
  createHash('sha256')
    .update(
      JSON.stringify({ words, chapters: chapters.map(({ title, start }) => ({ title, start })), brk, fmt }),
    )
    .digest('hex')
