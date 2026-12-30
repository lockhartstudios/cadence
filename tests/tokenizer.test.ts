import { expect, test } from 'vitest'
import { cleanText, tokenize } from '../src/core/tokenizer'

const words = (text: string) => tokenize(cleanText(text)).words

test.each([
  ['one  two\nthree', ['one', 'two', 'three']],
  ['ticking—slowly', ['ticking—', 'slowly']],
  ['a — b', ['a', '—', 'b']],
  ['—¿Sale el tren? —preguntó él.', ['—¿Sale', 'el', 'tren?', '—preguntó', 'él.']],
  ['—Nunca —dijo ella—, pero llega', ['—Nunca', '—dijo', 'ella—,', 'pero', 'llega']],
  ['“Wait—” she said', ['“Wait—”', 'she', 'said']],
  ['he said—"Yes"', ['he', 'said—', '"Yes"']],
  ['', []],
])('splits %j', (text, expected) => expect(words(text)).toEqual(expected))

test.each([
  ['an old survey [12], and', ['an', 'old', 'survey,', 'and']],
  ['two letters [3, 4].', ['two', 'letters.']],
  ['known[7] facts [1–3] here', ['known', 'facts', 'here']],
  ['the year [1999] stays', ['the', 'year', '[1999]', 'stays']],
])('removes citations in %j', (text, expected) => expect(words(text)).toEqual(expected))

test.each([
  ['answered . . . but', ['answered', '…', 'but']],
  ['Wait... Then', ['Wait…', 'Then']],
  ['“...and so', ['“…and', 'so']],
  ['end...Next', ['end…', 'Next']],
])('joins ellipses in %j', (text, expected) => expect(words(text)).toEqual(expected))

test('reports where each word starts', () => {
  const text = ' —Hola  a—b'
  const { words, starts } = tokenize(text)
  words.forEach((word, n) => expect(text.startsWith(word, starts[n])).toBe(true))
  expect(starts).toEqual([1, 8, 10])
})
