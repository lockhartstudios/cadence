import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { BOLD, ITALIC } from '../src/core/book'
import { parseFile } from '../src/parsers'
import { parseEpub } from '../src/parsers/epub'
import { decodeText } from '../src/parsers/txt'

const fixture = (name: string, as = name) =>
  new File([new Uint8Array(readFileSync(join(import.meta.dirname, 'fixtures', name)))], as)

/** The EPUB 2 sample with some files replaced or added. */
async function modified(files: Record<string, string>) {
  const zip = await JSZip.loadAsync(await fixture('epub2-ncx.epub').arrayBuffer())
  for (const [path, text] of Object.entries(files)) zip.file(path, text)
  return zip.generateAsync({ type: 'arraybuffer' })
}
const encryption = (uri: string) =>
  `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:EncryptedData><enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData></encryption>`

test('reads details, chapters and emphasis of an EPUB 3', async () => {
  const book = await parseFile(fixture('epub3-rich.epub'))
  expect(book).toMatchObject({ title: 'The Lighthouse Clock', author: 'Cadence Samples' })
  expect(book.chapters.map((c) => c.title)).toEqual(['1. The Arrival', '2. The Storm', '3. The Morning'])
  expect(book.covers).toHaveLength(1)
  expect(book.fmt[book.words.indexOf('long')]).toBe(ITALIC)
  expect(book.fmt[book.words.indexOf('not', 80)]).toBe(ITALIC | BOLD)
  const text = book.words.join(' ')
  expect(text).toContain('an old survey, and in two letters.')
  expect(text).not.toMatch(/footnote|script|\[/)
})

test('recognises files without an extension', async () => {
  expect((await parseFile(fixture('epub2-ncx.epub', 'document'))).title).toBe('An Accidental Garden')
})

test('uses the file name when there is no title', async () => {
  expect((await parseFile(fixture('plain.txt', 'My notes.txt'))).title).toBe('My notes')
})

test.each([
  ['drm.epub', 'drm.epub', 'drm'],
  ['damaged.epub', 'damaged.epub', 'damaged'],
  ['plain.txt', 'photo.jpg', 'unsupported'],
])('%s as %s fails with "%s"', async (name, as, code) => {
  await expect(parseFile(fixture(name, as))).rejects.toMatchObject({ name: 'ImportError', code })
})

test('an empty file says so', async () => {
  await expect(parseFile(new File([' \n '], 'a.txt'))).rejects.toMatchObject({ code: 'empty' })
})

test('encrypted chapters are DRM, encrypted fonts are not', async () => {
  const path = 'META-INF/encryption.xml'
  await expect(parseEpub(await modified({ [path]: encryption('OEBPS/c1.html') }))).rejects.toMatchObject({
    code: 'drm',
  })
  const book = await parseEpub(await modified({ [path]: encryption('OEBPS/font.otf') }))
  expect(book.words[0]).toBe('Seeds')
})

test('self-closing tags do not swallow the chapter', async () => {
  const html = '<html><head><title/></head><body><i id="x"/><p>Still<br/>here</p></body></html>'
  const book = await parseEpub(await modified({ 'OEBPS/c1.html': html }))
  expect(book.words.slice(0, 2)).toEqual(['Still', 'here'])
  expect(book.fmt).toEqual({})
})

test('reads old Spanish text files', () => {
  const bytes = (...values: number[]) => new Uint8Array(values).buffer
  expect(decodeText(bytes(0x6e, 0x69, 0xf1, 0x6f))).toBe('niño') // Windows-1252
  expect(decodeText(bytes(0x6e, 0x69, 0xc3, 0xb1, 0x6f))).toBe('niño') // UTF-8
  expect(decodeText(bytes(0xff, 0xfe, 0xf1, 0x00))).toBe('ñ') // UTF-16
})
