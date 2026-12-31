import type { BookText } from './book'
import type { Highlight } from './bookState'

/** A paragraph, heading or list item, ready to draw. */
export interface Block {
  /** First word, and the one after the last. */
  start: number
  end: number
  kind: 'heading' | 'line' | 'paragraph'
  text: string
  /** Where each word starts inside `text`. */
  offsets: number[]
  /** The rest of a paragraph that started before. */
  continued: boolean
}

/** Text files and PDFs can have huge paragraphs; cut them so each one is quick to redraw. */
const MAX_WORDS = 400

/** An em dash at the end already separates a word from the next. */
const gapAfter = (word: string) => (word.endsWith('—') ? '' : ' ')

export function chapterBlocks(book: BookText, from: number, to: number): Block[] {
  const blocks: Block[] = []
  let block: Block | undefined
  for (let i = from; i < to; i++) {
    const tag = book.brk[i]
    if (!block || tag || i - block.start >= MAX_WORDS) {
      const kind = /^h\d$/.test(tag ?? '') ? 'heading' : tag === 'li' || tag === 'br' ? 'line' : 'paragraph'
      block = { start: i, end: i, kind, text: '', offsets: [], continued: !tag && i > 0 }
      blocks.push(block)
    }
    const word = book.words[i]!
    block.offsets.push(block.text.length)
    block.text += word + gapAfter(word)
    block.end = i + 1
  }
  return blocks
}

/** The word at a character of the block; a space belongs to the word before it. */
export function wordAtOffset(block: Block, offset: number): number {
  let low = 0
  let high = block.offsets.length - 1
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (block.offsets[middle]! <= offset) low = middle
    else high = middle - 1
  }
  return block.start + low
}

/** Characters `[start, end)` of a word inside its block, without the space after it. */
export function wordRange(block: Block, word: number): [number, number] {
  const n = word - block.start
  const start = block.offsets[n]!
  return [start, start + block.text.slice(start, block.offsets[n + 1] ?? block.text.length).trimEnd().length]
}

/** Consecutive characters that look the same. */
export interface Run {
  text: string
  format: number
  highlight: Highlight | undefined
  current: boolean
}

/** Cuts a block where its look changes. `current` is the word being read, or -1. */
export function blockRuns(block: Block, fmt: BookText['fmt'], highlights: Highlight[], current: number): Run[] {
  const runs: Run[] = []
  const push = (run: Run) => {
    const last = runs.at(-1)
    if (last && last.format === run.format && last.highlight === run.highlight && last.current === run.current)
      last.text += run.text
    else runs.push(run)
  }
  let next = 0
  for (let i = block.start; i < block.end; i++) {
    while (next < highlights.length && highlights[next]!.to < i) next++
    const candidate = highlights[next]
    const highlight = candidate && candidate.from <= i ? candidate : undefined
    const n = i - block.start
    const slice = block.text.slice(block.offsets[n], block.offsets[n + 1])
    const word = slice.trimEnd()
    push({ text: word, format: fmt[i] ?? 0, highlight, current: i === current })
    // The space keeps the highlight only when the next word is in it too.
    if (word.length < slice.length)
      push({
        text: ' ',
        format: fmt[i] ?? 0,
        highlight: highlight && highlight.to > i ? highlight : undefined,
        current: false,
      })
  }
  return runs
}
