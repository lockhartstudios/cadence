import type { ParsedBook } from '../core/book'
import { ImportError } from './errors'
import type { Progress } from './pdf'
import { decodeText, parseText } from './txt'

/** Looks at the content first: Android sometimes hands over files without an extension. */
function detect(data: ArrayBuffer, name: string): 'epub' | 'pdf' | 'txt' | null {
  const head = new TextDecoder('latin1').decode(new Uint8Array(data, 0, Math.min(1024, data.byteLength)))
  if (head.startsWith('PK')) return 'epub'
  if (head.includes('%PDF-')) return 'pdf'
  if (/\.epub$/i.test(name)) return 'epub'
  if (/\.pdf$/i.test(name)) return 'pdf'
  return /\.txt$/i.test(name) ? 'txt' : null
}

type Parser = (data: ArrayBuffer, onProgress?: Progress) => ParsedBook | Promise<ParsedBook>

/** EPUB and PDF support is downloaded only when it is needed. */
async function loadParser(kind: 'epub' | 'pdf' | 'txt'): Promise<Parser> {
  if (kind === 'epub') return (await import('./epub')).parseEpub
  if (kind === 'pdf') return (await import('./pdf')).parsePdf
  return (data) => parseText(decodeText(data))
}

/** Reads a book file. Every failure is an ImportError. */
export async function parseFile(file: File, onProgress?: Progress): Promise<ParsedBook> {
  const data = await file.arrayBuffer()
  const kind = detect(data, file.name)
  if (!kind) throw new ImportError('unsupported')
  const parse = await loadParser(kind).catch((error) => {
    throw new ImportError('offline', error)
  })
  let book: ParsedBook
  try {
    book = await parse(data, onProgress)
  } catch (error) {
    throw error instanceof ImportError ? error : new ImportError('damaged', error)
  }
  if (!book.words.length) throw new ImportError('empty')
  return { ...book, title: book.title || file.name.replace(/\.\w+$/, '') }
}
