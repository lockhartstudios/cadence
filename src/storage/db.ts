import type { BookDetails, BookText } from '../core/book'
import { StorageError, toStorageError } from './errors'
import { transaction } from './idb'

/** What the library shows without loading the text. */
export interface BookMeta extends BookDetails {
  id: string
  title: string
  author: string
  /** Small JPEG as a data URL, or empty. */
  cover: string
  /** Cover chosen by the reader instead: one of DESIGNS, or 'photo' for their own `photo`. */
  design?: string
  photo?: string
  wordCount: number
  /** Name of the original file; empty for pasted text. */
  fileName: string
  addedAt: number
  /** Hash of the letters: equal for two copies of the same text. */
  textHash: string
  /** Came from the original app, so `id` is not a content hash. */
  legacy: boolean
  /** Set for the classics that come with Cadence. */
  catalogId?: string
}

const NAME = 'cadence'
const VERSION = 1

let connection: Promise<IDBDatabase> | undefined

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('books')
      request.result.createObjectStore('meta', { keyPath: 'id' })
    }
    request.onerror = () => reject(toStorageError(request.error))
    request.onblocked = () => reject(new StorageError('unavailable'))
    request.onsuccess = () => {
      const db = request.result
      const forget = () => {
        db.close()
        connection = undefined
      }
      db.onversionchange = forget // a newer version of the app is open in another tab
      db.onclose = forget
      resolve(db)
    }
  }).catch((error) => {
    connection = undefined
    throw toStorageError(error)
  })
  return connection
}

export async function putBook(meta: BookMeta, { words, chapters, brk, fmt }: BookText): Promise<void> {
  await transaction(await connect(), ['books', 'meta'], 'readwrite', (tx) => {
    tx.objectStore('books').put({ words, chapters, brk, fmt }, meta.id)
    tx.objectStore('meta').put(meta)
  })
}

export async function getBook(id: string): Promise<BookText | undefined> {
  return transaction(await connect(), ['books'], 'readonly', (tx) => tx.objectStore('books').get(id))
}

export async function getMeta(id: string): Promise<BookMeta | undefined> {
  return transaction(await connect(), ['meta'], 'readonly', (tx) => tx.objectStore('meta').get(id))
}

export async function listMeta(): Promise<BookMeta[]> {
  return transaction(await connect(), ['meta'], 'readonly', (tx) => tx.objectStore('meta').getAll())
}

/** Changes what the library shows about a book; its text stays the same. */
export async function updateMeta(id: string, change: Partial<Omit<BookMeta, 'id'>>): Promise<void> {
  await transaction(await connect(), ['meta'], 'readwrite', (tx) => {
    const store = tx.objectStore('meta')
    const saved = store.get(id)
    saved.onsuccess = () => {
      if (saved.result) store.put({ ...(saved.result as BookMeta), ...change })
    }
  })
}

export async function deleteBook(id: string): Promise<void> {
  await transaction(await connect(), ['books', 'meta'], 'readwrite', (tx) => {
    tx.objectStore('books').delete(id)
    tx.objectStore('meta').delete(id)
  })
}
