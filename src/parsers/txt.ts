import { normalizeChapters, type ParsedBook } from '../core/book'
import { cleanText, tokenize } from '../core/tokenizer'

export function parseText(text: string): ParsedBook {
  const words: string[] = []
  const brk: ParsedBook['brk'] = {}
  for (const line of text.split(/\n+/)) {
    const found = tokenize(cleanText(line)).words
    if (!found.length) continue
    brk[words.length] = 'p'
    for (const word of found) words.push(word)
  }
  return { words, brk, fmt: {}, chapters: normalizeChapters([]), title: '', author: '', covers: [] }
}

/** UTF-8 or UTF-16 when valid; otherwise Windows-1252, common in older Spanish files. */
export function decodeText(data: ArrayBuffer): string {
  const [a, b] = new Uint8Array(data, 0, Math.min(2, data.byteLength))
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(data)
  if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(data)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(data)
  } catch {
    return new TextDecoder('windows-1252').decode(data)
  }
}
