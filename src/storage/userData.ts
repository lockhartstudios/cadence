import { create } from 'zustand'
import { cleanBookState, NEW_BOOK_STATE, type BookState } from '../core/bookState'
import { cleanSettings, type Settings } from '../core/settings'

/**
 * Settings and reading progress, in localStorage. Each book has its own key, so saving the
 * position is cheap and two open tabs do not overwrite each other's books.
 */
const PREFIX = 'cadence:'
const SETTINGS = `${PREFIX}settings`
const BOOK = `${PREFIX}book:`
/** Saved with every value, to convert it if its shape changes one day. */
const VERSION = 1

/** Kept with progress restored from a backup until its book is added again. */
export interface Waiting {
  textHash: string
  wordCount: number
}
export type SavedState = BookState & { waiting?: Waiting }

interface UserData {
  settings: Settings
  books: Record<string, SavedState>
  /** The last save failed: changes will be lost when the app closes. */
  saveFailed: boolean
}

function read(key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function readBook(key: string): SavedState {
  const raw = read(key)
  const waiting = raw?.waiting as Waiting | undefined
  return { ...cleanBookState(raw), ...(waiting && { waiting }) }
}

function load(): UserData {
  const books: UserData['books'] = {}
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(BOOK)) books[key.slice(BOOK.length)] = readBook(key)
    }
  } catch {
    // Storage blocked by the browser: the app still works, without saving.
  }
  return { settings: cleanSettings(read(SETTINGS)), books, saveFailed: false }
}

export const useUserData = create<UserData>(load)

function save(key: string, value: object | null): void {
  let saveFailed = false
  try {
    if (value) localStorage.setItem(key, JSON.stringify({ v: VERSION, ...value }))
    else localStorage.removeItem(key)
  } catch {
    saveFailed = true
  }
  if (useUserData.getState().saveFailed !== saveFailed) useUserData.setState({ saveFailed })
}

export function updateSettings(change: Partial<Settings>): void {
  const settings = cleanSettings({ ...useUserData.getState().settings, ...change })
  useUserData.setState({ settings })
  save(SETTINGS, settings)
}

export const getBookState = (id: string): SavedState => useUserData.getState().books[id] ?? NEW_BOOK_STATE

export function updateBookState(id: string, change: Partial<SavedState>): void {
  const state = { ...getBookState(id), ...change }
  useUserData.setState(({ books }) => ({ books: { ...books, [id]: state } }))
  save(BOOK + id, state)
}

export function removeBookState(id: string): void {
  useUserData.setState(({ books }) => ({
    books: Object.fromEntries(Object.entries(books).filter(([key]) => key !== id)),
  }))
  save(BOOK + id, null)
}

/** Reads everything again, for example after another tab changed it. */
export const reloadUserData = (): void => useUserData.setState(load())

/** Keeps open tabs in step. Returns a function to stop. */
export function watchOtherTabs(): () => void {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === null || key.startsWith(PREFIX)) reloadUserData()
  }
  addEventListener('storage', onStorage)
  return () => removeEventListener('storage', onStorage)
}
