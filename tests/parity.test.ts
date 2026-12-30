import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { focusIndex, wordDelay } from '../src/core/timing'
import { parseEpub } from '../src/parsers/epub'
import { parseText } from '../src/parsers/txt'
import { byLetters, comparable, golden, hash } from './golden/compare'

/** Compares against what the original app produced. PDF is covered in e2e/parsers.spec.ts. */
const read = (name: string) => readFileSync(join(import.meta.dirname, 'fixtures', name))
const epub = (name: string) => parseEpub(new Uint8Array(read(name)).buffer)

test('books without loose punctuation are read exactly the same', async () => {
  expect(comparable(await epub('epub2-ncx.epub'))).toEqual(comparable(golden['epub2-ncx.epub']))
  expect(comparable(parseText(read('plain.txt').toString()))).toEqual(comparable(golden['plain.txt']))
})

test('the long book is read exactly the same', async () => {
  const book = await epub('long.epub')
  expect(book.words.length).toBe(golden['long.epub'].wordCount)
  expect(hash(book)).toBe(golden['long.epub'].sha256)
})

test.each(['epub3-rich.epub', 'spanish.epub'] as const)('%s differs only in loose punctuation', async (name) => {
  const book = await epub(name)
  expect(byLetters(book)).toEqual(byLetters(golden[name]))
  expect(book.words.filter((word) => !/[\p{L}\p{N}…]/u.test(word))).toEqual([])
  expect(book.words.length).toBeLessThan(golden[name].words.length)
})

test('focus letter and pauses match the original', () => {
  for (const [name, old] of Object.entries(golden)) {
    if (!('words' in old)) continue // the long book is stored as a hash
    old.words.forEach((word, i) => {
      expect(focusIndex(word), `${name}: ${word}`).toBe(old.focus[i])
      if (/^Sra?\.$/.test(word)) return // fixed: no longer read as the end of a sentence
      expect(wordDelay(old, i, { wpm: 275, gap: 400 }), `${name}: ${word}`).toBeCloseTo(old.delays[i]!, 6)
    })
  }
})
