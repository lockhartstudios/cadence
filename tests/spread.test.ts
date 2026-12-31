import { expect, test } from 'vitest'
import type { BookText } from '../src/core/book'
import { follow, openSpread, wordBehind } from '../src/core/spread'

const words = Array.from({ length: 5000 }, (_, n) => `w${n}`)
const book = {
  words,
  brk: { 0: 'h1', 980: 'p', 3000: 'h1' },
  fmt: {},
  chapters: [
    { title: 'One', start: 0 },
    { title: 'Two', start: 3000 },
  ],
} as unknown as BookText

test('pages start with their paragraph when it is near', () => {
  expect(openSpread(book, 1000).from).toBe(980)
  expect(openSpread(book, 2000).from).toBe(2000)
})

test('reading past the last word turns the page, and going back opens the same pages', () => {
  const first = { ...openSpread(book, 0), to: 300 }
  expect(follow(first, 299, book)).toBe(first)
  const second = follow(first, 300, book)
  expect(second).toMatchObject({ from: 300, to: null, behind: [0], leaving: { from: 0, to: 300, forward: true } })
  expect(wordBehind(second, book)).toBe(0)
  const again = follow({ ...second, to: 610 }, 0, book)
  expect(again).toMatchObject({ from: 0, behind: [], leaving: { from: 300, to: 610, forward: false } })
  expect(wordBehind(again, book)).toBeNull()
})

test('without a history it guesses the pages behind, inside the chapter before', () => {
  expect(wordBehind({ ...openSpread(book, 3000), size: 400 }, book)).toBe(2600)
  expect(wordBehind({ ...openSpread(book, 100), size: 400 }, book)).toBe(0)
})
