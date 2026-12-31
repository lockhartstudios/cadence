import { normalizeChapters, type BookText, type Chapter } from '../core/book'
import { cleanBookState, mergeBookStates, type BookState, type HighlightColor } from '../core/bookState'
import { FONTS, type Settings } from '../core/settings'
import { putBook } from './db'
import { toStorageError, type StorageError } from './errors'
import { transaction } from './idb'
import { hashText } from './library'
import { getBookState, updateBookState, updateSettings } from './userData'

/**
 * Copies books and progress saved by the original app (see legacy/index.html). It never changes
 * or deletes the original data. It remembers what it copied, so it can run on every start: a
 * failed book is tried again, and a book removed later does not come back.
 */
const DONE_KEY = 'cadence:migration'
const PASTED = 'Pasted text'

export interface MigrationResult {
  copied: number
  /** Why some books could not be copied; they are tried again on the next start. */
  error?: StorageError
}

interface LegacyBook {
  id?: string
  name?: string
  title?: string
  author?: string
  cover?: string
  words?: string[]
  chapters?: Chapter[]
  brk?: Record<number, string>
  fmt?: Record<number, number>
}

const COLORS: Record<string, HighlightColor> = {
  '#f0d33c': 'yellow',
  '#98dd82': 'green',
  '#97b8f8': 'blue',
  '#fa9aae': 'pink',
  '#c4aef5': 'purple',
  u: 'underline',
}

/** The original wrote some values as JSON and some as plain text. */
function readJson<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback
  } catch {
    return fallback
  }
}

/** Opens the original database, or null if there is none. Never creates it. */
function openLegacy(): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('reader')
    let missing = false
    request.onupgradeneeded = () => {
      missing = true
      request.transaction!.abort()
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => (missing ? resolve(null) : reject(toStorageError(request.error)))
  })
}

function legacySettings(): Partial<Settings> {
  const settings: Partial<Settings> = {}
  const get = (key: string) => localStorage.getItem(key)
  if (get('wpm')) settings.wpm = Number(get('wpm'))
  if (get('gap')) settings.gap = Number(get('gap'))
  const font = FONTS.find(({ legacy }) => legacy === get('font'))
  if (font) settings.font = font.id
  // The original showed the text unless told otherwise; its readers keep seeing it.
  if (get('follow') !== null || get('last') !== null) settings.follow = get('follow') !== ''
  return settings
}

function legacyState(id: string, now: number): BookState {
  const byBook = <T>(key: string) => readJson<Record<string, T>>(key, {})[id]
  const [oldestId, oldestPosition] = readJson<[string?, number?]>('pos', [])
  const recent = readJson<string[]>('recent', [])
  const order = recent.length ? recent.indexOf(id) : localStorage.getItem('last') === id ? 0 : -1
  const highlights = byBook<{ a: number; b: number; c: string; t?: number }[]>('hl')
  return cleanBookState({
    position: byBook<number>('places') ?? (oldestId === id ? oldestPosition : 0),
    chapter: byBook<string>('chap') ?? '',
    // Only the order was saved, not the time: one second apart keeps it.
    openedAt: order === -1 ? 0 : now - order * 1000,
    finished: byBook<boolean>('read') === true,
    highlights: Array.isArray(highlights)
      ? highlights.map(({ a, b, c, t }) => ({ from: a, to: b, color: COLORS[c], at: t }))
      : [],
  })
}

/** PDF chapter titles used leading spaces to show their level. */
function chaptersOf(book: LegacyBook): Chapter[] {
  return normalizeChapters(
    (book.chapters ?? []).map(({ title, start }) => ({
      title: title.trim(),
      start,
      depth: Math.floor((title.length - title.trimStart().length) / 2),
    })),
  )
}

async function copyBook(id: string, book: LegacyBook, now: number): Promise<void> {
  const words = book.words!
  const text: BookText = { words, chapters: chaptersOf(book), brk: book.brk ?? {}, fmt: book.fmt ?? {} }
  const pasted = book.name === PASTED
  await putBook(
    {
      id,
      title: book.title || (book.name ?? id).replace(/\.\w+$/, ''),
      author: book.author ?? '',
      cover: book.cover ?? '',
      wordCount: words.length,
      fileName: pasted ? '' : (book.name ?? ''),
      addedAt: now,
      textHash: await hashText(words),
      legacy: true,
    },
    text,
  )
  updateBookState(id, mergeBookStates(getBookState(id), legacyState(id, now)))
}

async function run(): Promise<MigrationResult> {
  const done = readJson<{ settings?: boolean; books?: string[] }>(DONE_KEY, {})
  const books = new Set(done.books)
  const remember = () =>
    localStorage.setItem(DONE_KEY, JSON.stringify({ v: 1, settings: true, books: [...books] }))

  let copied = 0
  try {
    if (!done.settings) {
      const settings = legacySettings()
      if (Object.keys(settings).length) updateSettings(settings)
      remember()
    }
    const db = await openLegacy()
    if (!db) return { copied }
    try {
      if (!db.objectStoreNames.contains('s')) return { copied }
      const keys = await transaction(db, ['s'], 'readonly', (tx) => tx.objectStore('s').getAllKeys())
      const now = Date.now()
      let error: StorageError | undefined
      for (const key of keys.map(String)) {
        if (key.startsWith('meta:') || books.has(key)) continue
        try {
          const book: LegacyBook | undefined = await transaction(db, ['s'], 'readonly', (tx) =>
            tx.objectStore('s').get(key),
          )
          if (Array.isArray(book?.words) && book.words.length) {
            // The first version kept a single book under the key "book".
            await copyBook(key === 'book' ? (book.id ?? key) : key, book, now)
            copied++
          }
          books.add(key)
          remember()
        } catch (problem) {
          error ??= toStorageError(problem)
        }
      }
      return { copied, ...(error && { error }) }
    } finally {
      db.close()
    }
  } catch (problem) {
    return { copied, error: toStorageError(problem) }
  }
}

let running: Promise<MigrationResult> | undefined

/** Never throws: without the original data the app works all the same. */
export function migrateLegacy(): Promise<MigrationResult> {
  running ??= run().finally(() => (running = undefined))
  return running
}
