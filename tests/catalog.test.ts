import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { CATALOG } from '../src/catalog/books'
import { parseFile } from '../src/parsers'

const file = (id: string) => {
  const path = join(import.meta.dirname, '../public/catalog', `${id}.epub`)
  return new File([new Uint8Array(readFileSync(path))], `${id}.epub`)
}

test.each(CATALOG)('$title opens, and its details are right', { timeout: 30_000 }, async (entry) => {
  const book = await parseFile(file(entry.id))
  expect(book).toMatchObject({ title: entry.title, author: entry.author })
  expect(book.words.length).toBe(entry.words)
  expect(book.chapters.length).toBeGreaterThan(9)
  expect(book.words.join(' ')).not.toMatch(/gutenberg|_(png|jpg)/i)
})
