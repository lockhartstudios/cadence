import { expect, test } from 'vitest'
import type { BookText } from '../src/core/book'
import type { Highlight } from '../src/core/bookState'
import { blockRuns, chapterBlocks, wordAtOffset, wordRange } from '../src/core/blocks'
import { setHighlight } from '../src/core/highlights'

const book = (text: string, brk: BookText['brk'] = {}, fmt: BookText['fmt'] = {}): BookText => ({
  words: text.split(' '), chapters: [{ title: '', start: 0 }], brk, fmt,
})
const mark = (from: number, to: number, color: Highlight['color'] = 'yellow'): Highlight => ({ from, to, color, at: 1 })

test('cuts a chapter into headings, lines and paragraphs', () => {
  const blocks = chapterBlocks(book('Title One two— three item', { 0: 'h2', 1: 'p', 4: 'li' }), 0, 5)
  expect(blocks.map((b) => [b.kind, b.text, b.start, b.end])).toEqual([
    ['heading', 'Title ', 0, 1],
    ['paragraph', 'One two—three ', 1, 4],
    ['line', 'item ', 4, 5],
  ])
})

test('finds words by character and characters by word', () => {
  const [block] = chapterBlocks(book('skip One two— three'), 1, 4) as [ReturnType<typeof chapterBlocks>[0]]
  expect([0, 2, 3, 4, 7, 8, 12].map((at) => wordAtOffset(block, at))).toEqual([1, 1, 1, 2, 2, 3, 3])
  expect(wordRange(block, 2)).toEqual([4, 8])
  expect(wordRange(block, 3)).toEqual([8, 13])
})

test('very long paragraphs are cut without losing words', () => {
  const blocks = chapterBlocks(book(Array(1000).fill('w').join(' ')), 0, 1000)
  expect(blocks.map((b) => b.end - b.start)).toEqual([400, 400, 200])
})

test('groups the text by how it looks', () => {
  const b = book('a b c d e', {}, { 4: 1 })
  const [block] = chapterBlocks(b, 0, 5)
  const runs = blockRuns(block!, b.fmt, [mark(1, 2)], 3)
  expect(runs.map((r) => [r.text, r.highlight?.color, r.current, r.format])).toEqual([
    ['a ', undefined, false, 0],
    ['b c', 'yellow', false, 0],
    [' ', undefined, false, 0],
    ['d', undefined, true, 0],
    [' ', undefined, false, 0],
    ['e ', undefined, false, 1],
  ])
  expect(runs.map((r) => r.text).join('')).toBe(block!.text)
})

test('a new highlight cuts the ones under it', () => {
  expect(setHighlight([mark(0, 10)], 4, 6, 'blue', 1)).toEqual([mark(0, 3), mark(4, 6, 'blue'), mark(7, 10)])
  expect(setHighlight([mark(0, 3), mark(5, 9)], 2, 6, null, 1)).toEqual([mark(0, 1), mark(7, 9)])
})
