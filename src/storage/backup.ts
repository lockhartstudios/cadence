import { cleanBookState, mergeBookStates, moveBookState } from '../core/bookState'
import { cleanSettings } from '../core/settings'
import { proportional } from '../core/sameBook'
import { listMeta } from './db'
import { getBookState, updateBookState, updateSettings, useUserData, type Waiting } from './userData'

/**
 * A small file with settings, progress and highlights, but not the books themselves. Progress of
 * a book that is not on the phone waits until that book is added.
 */
const APP = 'cadence'
const VERSION = 1

export class BackupError extends Error {
  readonly code = 'not-a-backup'
}

export async function exportBackup(): Promise<string> {
  const { settings, books } = useUserData.getState()
  const library = new Map((await listMeta()).map((meta) => [meta.id, meta]))
  const entries = Object.entries(books).flatMap(([id, { waiting, ...state }]) => {
    const meta = library.get(id)
    const source: Waiting | undefined = meta ?? waiting
    if (!source) return []
    return [{ id, title: meta?.title, textHash: source.textHash, wordCount: source.wordCount, state }]
  })
  return JSON.stringify(
    { app: APP, version: VERSION, exportedAt: new Date().toISOString(), settings, books: entries },
    null,
    1,
  )
}

export const backupFileName = (date = new Date()) => `cadence-backup-${date.toISOString().slice(0, 10)}.json`

/** Adds a backup to what is on the phone. Keeps the latest position and all highlights. */
export async function importBackup(text: string): Promise<{ books: number; waiting: number }> {
  const data = parse(text)
  const library = await listMeta()
  let waiting = 0
  for (const { id, textHash, wordCount, state } of data.books) {
    const saved = cleanBookState(state)
    const meta = library.find((m) => m.id === id) ?? library.find((m) => m.textHash === textHash)
    if (meta) {
      const moved = moveBookState(saved, proportional(wordCount, meta.wordCount))
      updateBookState(meta.id, mergeBookStates(getBookState(meta.id), moved))
    } else {
      waiting++
      updateBookState(id, { ...mergeBookStates(getBookState(id), saved), waiting: { textHash, wordCount } })
    }
  }
  updateSettings(cleanSettings(data.settings))
  return { books: data.books.length, waiting }
}

interface Entry extends Waiting {
  id: string
  state: unknown
}

function parse(text: string): { settings: unknown; books: Entry[] } {
  let data: { app?: unknown; version?: unknown; settings?: unknown; books?: unknown } | null
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError()
  }
  if (data?.app !== APP || data.version !== VERSION || !Array.isArray(data.books)) throw new BackupError()
  const valid = (entry: Partial<Entry> | null): entry is Entry =>
    typeof entry?.id === 'string' && typeof entry.textHash === 'string' && Number(entry.wordCount) > 0
  return { settings: data.settings, books: data.books.filter(valid) }
}
