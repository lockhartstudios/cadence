import type { BookText, ParsedBook } from '../core/book'
import { moveBookState, mergeBookStates } from '../core/bookState'
import { indexTranslator, isSameBook, proportional } from '../core/sameBook'
import { parseFile } from '../parsers'
import { makeCover } from '../parsers/cover'
import { ImportError } from '../parsers/errors'
import type { Progress } from '../parsers/pdf'
import { parseText } from '../parsers/txt'
import { deleteBook, getBook, getMeta, listMeta, putBook, type BookMeta } from './db'
import { getBookState, removeBookState, updateBookState, useUserData } from './userData'

export { getBook, listMeta as listBooks, updateMeta } from './db'

export interface AddResult {
  meta: BookMeta
  /** False when the same book was already in the library. */
  added: boolean
}

const TITLE_WORDS = 6

async function sha256(data: BufferSource): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export const hashText = (words: string[]) => sha256(new TextEncoder().encode(words.join('')))

export async function addFile(file: File, onProgress?: Progress, catalogId?: string): Promise<AddResult> {
  const id = await sha256(await file.arrayBuffer())
  const known = await getMeta(id)
  if (known) return { meta: known, added: false }
  return add(id, await parseFile(file, onProgress), file.name, catalogId)
}

export async function addText(text: string): Promise<AddResult> {
  const book = parseText(text)
  if (!book.words.length) throw new ImportError('empty')
  const id = await sha256(new TextEncoder().encode(text))
  const start = book.words.slice(0, TITLE_WORDS).join(' ')
  const title = book.words.length > TITLE_WORDS ? `${start}…` : start
  return add(id, { ...book, title }, '')
}

async function add(id: string, book: ParsedBook, fileName: string, catalogId?: string): Promise<AddResult> {
  const textHash = await hashText(book.words)
  const library = await listMeta()

  // Another copy of the same text, for example downloaded twice.
  const copy = library.find((meta) => !meta.legacy && meta.textHash === textHash)
  if (copy) return { meta: copy, added: false }

  const meta: BookMeta = {
    id,
    title: book.title,
    author: book.author,
    cover: await makeCover(book.covers),
    wordCount: book.words.length,
    fileName,
    addedAt: Date.now(),
    textHash,
    legacy: false,
    ...(book.language && { language: book.language }),
    ...(book.about && { about: book.about }),
    ...(book.genre && { genre: book.genre }),
    ...(book.year && { year: book.year }),
    ...(catalogId && { catalogId }),
  }
  await putBook(meta, book)

  // A book brought over from the original app is replaced by this better reading of it. The text
  // must match: a different book may have the same file name.
  for (const old of library.filter((m) => m.legacy && (m.textHash === textHash || m.fileName === fileName))) {
    const oldText = await getBook(old.id)
    if (!oldText || !isSameBook(oldText.words, book.words)) continue
    adoptState(old.id, id, indexTranslator(oldText.words, book.words))
    await removeBook(old.id)
  }
  // Progress restored from a backup that was waiting for this text.
  for (const [oldId, { waiting }] of Object.entries(useUserData.getState().books)) {
    if (waiting?.textHash !== textHash) continue
    if (oldId === id) updateBookState(id, { waiting: undefined })
    else {
      adoptState(oldId, id, proportional(waiting.wordCount, book.words.length))
      removeBookState(oldId)
    }
  }
  return { meta, added: true }
}

function adoptState(from: string, to: string, newIndex: (index: number) => number): void {
  const moved = moveBookState(getBookState(from), newIndex)
  updateBookState(to, { ...mergeBookStates(getBookState(to), moved), waiting: undefined })
}

/** Removes the book and everything saved about it. */
export async function removeBook(id: string): Promise<void> {
  await deleteBook(id)
  removeBookState(id)
}

export type { BookMeta, BookText }
