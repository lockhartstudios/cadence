import { create } from 'zustand'
import { listBooks, type BookMeta } from '../storage/library'
import { migrateLegacy } from '../storage/migrateLegacy'
import { watchOtherTabs } from '../storage/userData'
import { errorText } from './errorText'
import { strings } from '../strings'

interface Library {
  /** Sorted by title; null while loading. */
  books: BookMeta[] | null
  /** Result of the last action, shown under the title. */
  notice: string
  /** Books are being added; its messages survive a change of screen. */
  importing: boolean
}

export const useLibrary = create<Library>(() => ({ books: null, notice: '', importing: false }))

export const setNotice = (notice: string): void => useLibrary.setState({ notice })

/** The result of an action is old news on the next screen. */
export function clearNotice(): void {
  if (!useLibrary.getState().importing) setNotice('')
}

export async function refreshLibrary(): Promise<void> {
  try {
    const books = await listBooks()
    useLibrary.setState({ books: books.sort((a, b) => a.title.localeCompare(b.title)) })
  } catch (error) {
    useLibrary.setState({ books: [], notice: errorText(error) })
  }
}

/** Runs once when the app opens. Returns a function to stop. */
export function startLibrary(): () => void {
  void (async () => {
    await refreshLibrary()
    const { copied, error } = await migrateLegacy()
    if (copied) await refreshLibrary()
    if (error) setNotice(strings.migrationFailed)
  })()
  return watchOtherTabs()
}
