import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Highlight } from '../src/core/bookState'
import { golden } from './golden/compare'

const fixture = (name: string, as = name) =>
  new File([new Uint8Array(readFileSync(join(import.meta.dirname, 'fixtures', name)))], as)
const txt = (text: string, name = 'book.txt') => new File([text], name)
const mark = (from: number, to: number, color: Highlight['color'] = 'yellow'): Highlight => ({ from, to, color, at: 5 })

/** The app as it is right after opening it: modules start from zero, saved data stays. */
async function start() {
  vi.resetModules()
  return {
    ...(await import('../src/storage/library')),
    ...(await import('../src/storage/userData')),
    ...(await import('../src/storage/migrateLegacy')),
    ...(await import('../src/storage/backup')),
  }
}
type App = Awaited<ReturnType<typeof start>>

function newPhone() {
  vi.stubGlobal('indexedDB', new IDBFactory())
  localStorage.clear()
}
beforeEach(newPhone)
afterEach(() => vi.restoreAllMocks())

const titles = async (app: App) => (await app.listBooks()).map((b) => b.title).sort()

// Library

test('books and progress are still there after closing the app', async () => {
  const app = await start()
  const { meta } = await app.addFile(fixture('epub3-rich.epub'))
  app.updateBookState(meta.id, { position: 30, highlights: [mark(2, 4)] })
  app.updateSettings({ wpm: 450, font: 'georgia' })

  const again = await start()
  expect(await again.listBooks()).toMatchObject([{ title: 'The Lighthouse Clock', wordCount: 156 }])
  expect((await again.getBook(meta.id))!.words).toHaveLength(156)
  expect(again.getBookState(meta.id)).toMatchObject({ position: 30, highlights: [mark(2, 4)] })
  expect(again.useUserData.getState().settings).toMatchObject({ wpm: 450, font: 'georgia', gap: 400 })
})

test('fixed: two books with the same file name are kept apart', async () => {
  const app = await start()
  const first = await app.addFile(txt('the first book here'))
  app.updateBookState(first.meta.id, { position: 2 })
  const second = await app.addFile(txt('a completely different second story'))
  expect(await app.listBooks()).toHaveLength(2)
  expect(app.getBookState(first.meta.id).position).toBe(2)
  expect(app.getBookState(second.meta.id).position).toBe(0)
})

test('fixed: two pasted texts with the same number of words are kept apart', async () => {
  const app = await start()
  await app.addText('one two')
  await app.addText('red blue')
  expect(await titles(app)).toEqual(['one two', 'red blue'])
})

test('adding the same book again keeps its progress', async () => {
  const app = await start()
  const { meta } = await app.addFile(fixture('spanish.epub'))
  app.updateBookState(meta.id, { position: 12 })
  expect(await app.addFile(fixture('spanish.epub', 'copy.epub'))).toMatchObject({ added: false })
  expect(await app.listBooks()).toHaveLength(1)
  expect(app.getBookState(meta.id).position).toBe(12)
})

test('removing a book removes its progress', async () => {
  const app = await start()
  const { meta } = await app.addText('some text')
  app.updateBookState(meta.id, { position: 1 })
  await app.removeBook(meta.id)
  expect(await app.listBooks()).toEqual([])
  expect(Object.keys(localStorage)).toEqual([])
})

test('says when there is no space, and saves nothing by halves', async () => {
  const app = await start()
  const put = IDBObjectStore.prototype.put
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...args: unknown[]) {
    if (this.name === 'meta') throw new DOMException('full', 'QuotaExceededError')
    return put.apply(this as never, args as never) as never
  } as never)
  await expect(app.addText('some text')).rejects.toMatchObject({ name: 'StorageError', code: 'full' })
  vi.restoreAllMocks()
  expect(await app.listBooks()).toEqual([])
})

test('reports when progress cannot be saved, and recovers', async () => {
  const app = await start()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  app.updateSettings({ wpm: 500 })
  expect(app.useUserData.getState()).toMatchObject({ saveFailed: true, settings: { wpm: 500 } })
  vi.restoreAllMocks()
  app.updateSettings({ wpm: 525 })
  expect(app.useUserData.getState().saveFailed).toBe(false)
})

test('damaged saved values fall back to safe ones', async () => {
  localStorage.setItem('cadence:settings', '{"wpm":99999,"gap":"x","font":"comic"}')
  localStorage.setItem('cadence:book:a', '{broken')
  localStorage.setItem('cadence:book:b', '{"position":-4,"highlights":[null,{"from":3,"to":1}]}')
  const { settings, books } = (await start()).useUserData.getState()
  expect(settings).toEqual({
    wpm: 900, gap: 400, follow: false, font: 'literata', theme: 'night', nightLight: false, wordSize: 32,
    goal: 20, goalWeek: 140, goalMonth: 600, goalYear: 12, meanings: {},
    language: 'auto', layout: 'grid', sort: 'recent',
  })
  expect(books.a!.position).toBe(0)
  expect(books.b).toMatchObject({ position: 0, highlights: [] })
})

// Migration from the original app

/** Writes a phone's data exactly as legacy/index.html does. */
async function seedLegacy(records: Record<string, unknown>, local: Record<string, unknown> = {}) {
  await new Promise<void>((resolve) => {
    const request = indexedDB.open('reader', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('s')
    request.onsuccess = () => {
      const tx = request.result.transaction('s', 'readwrite')
      for (const [key, value] of Object.entries(records)) tx.objectStore('s').put(value, key)
      tx.oncomplete = () => {
        request.result.close()
        resolve()
      }
    }
  })
  for (const [key, value] of Object.entries(local))
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
}
const legacyBook = (name: string, words: string[], more = {}) => ({
  id: name + words.length, name, words, chapters: [], ...more,
})
const rich = () => {
  const { words, chapters, brk, fmt } = golden['epub3-rich.epub']
  return legacyBook('epub3-rich.epub', words, { chapters, brk, fmt, title: 'The Lighthouse Clock', cover: 'data:x' })
}

test('copies books, progress, highlights and settings, and leaves the originals', async () => {
  const other = legacyBook('notes.pdf', ['some', 'words'], { chapters: [{ title: '  Inner', start: 0 }] })
  await seedLegacy(
    { [rich().id]: rich(), [`meta:${rich().id}`]: {}, [other.id]: other },
    {
      places: { [rich().id]: 70 },
      recent: [other.id, rich().id],
      read: { [other.id]: true },
      chap: { [rich().id]: '2. The Storm' },
      hl: { [rich().id]: [{ a: 3, b: 6, c: '#98dd82', t: 99 }, { a: 10, b: 10, c: 'u' }] },
      wpm: '425', gap: '0', follow: '', font: "'EB Garamond',serif",
    },
  )
  const before = { ...localStorage }
  const app = await start()
  expect(await app.migrateLegacy()).toEqual({ copied: 2 })

  expect(await titles(app)).toEqual(['The Lighthouse Clock', 'notes'])
  expect(app.useUserData.getState().settings).toMatchObject({ wpm: 425, gap: 0, follow: false, font: 'garamond' })
  const state = app.getBookState(rich().id)
  expect(state).toMatchObject({
    position: 70, chapter: '2. The Storm', finished: false,
    highlights: [{ from: 3, to: 6, color: 'green', at: 99 }, { from: 10, to: 10, color: 'underline', at: 0 }],
  })
  expect(app.getBookState(other.id).finished).toBe(true)
  expect(app.getBookState(other.id).openedAt).toBeGreaterThan(state.openedAt)
  expect((await app.getBook(other.id))!.chapters).toEqual([{ title: 'Inner', start: 0, depth: 1 }])

  expect({ ...localStorage }).toMatchObject(before)
  const reader = await new Promise<IDBDatabase>((r) => {
    const q = indexedDB.open('reader')
    q.onsuccess = () => r(q.result)
  })
  const keys = await new Promise((r) => {
    const q = reader.transaction('s').objectStore('s').getAllKeys()
    q.onsuccess = () => r(q.result)
  })
  expect(keys).toHaveLength(3)
})

test('running again does not undo what the reader did since', async () => {
  const other = legacyBook('notes.txt', ['some', 'words'])
  await seedLegacy({ [rich().id]: rich(), [other.id]: other }, { places: { [rich().id]: 70 }, wpm: '425' })
  let app = await start()
  await app.migrateLegacy()
  app.updateBookState(rich().id, { position: 90 })
  app.updateSettings({ wpm: 600 })
  await app.removeBook(other.id)

  app = await start()
  expect(await app.migrateLegacy()).toEqual({ copied: 0 })
  expect(await titles(app)).toEqual(['The Lighthouse Clock'])
  expect(app.getBookState(rich().id).position).toBe(90)
  expect(app.useUserData.getState().settings.wpm).toBe(600)
})

test('a book that did not fit is tried again on the next start', async () => {
  await seedLegacy({ [rich().id]: rich() }, { places: { [rich().id]: 70 } })
  let app = await start()
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  expect(await app.migrateLegacy()).toMatchObject({ copied: 0, error: { code: 'full' } })
  vi.restoreAllMocks()
  app = await start()
  expect(await app.migrateLegacy()).toEqual({ copied: 1 })
  expect(app.getBookState(rich().id).position).toBe(70)
})

test('understands data from the first version of the original app', async () => {
  const old = legacyBook('old.txt', ['one', 'two', 'three'])
  await seedLegacy({ book: old }, { pos: [old.id, 2], last: old.id })
  const app = await start()
  await app.migrateLegacy()
  expect(await titles(app)).toEqual(['old'])
  expect(app.getBookState(old.id).position).toBe(2)
  expect(app.getBookState(old.id).openedAt).toBeGreaterThan(0)
})

test('does nothing on a new phone', async () => {
  const app = await start()
  expect(await app.migrateLegacy()).toEqual({ copied: 0 })
  expect((await indexedDB.databases()).map((db) => db.name)).not.toContain('reader')
})

test('adding the file of a copied book replaces it and keeps the place exactly', async () => {
  const old = golden['epub3-rich.epub'].words
  const place = old.indexOf('storm') // after the loose commas, so its index changes
  await seedLegacy(
    { [rich().id]: rich() },
    { places: { [rich().id]: place }, hl: { [rich().id]: [{ a: place, b: place + 2, c: 'u' }] } },
  )
  const app = await start()
  await app.migrateLegacy()
  const { meta } = await app.addFile(fixture('epub3-rich.epub'))

  expect(await app.listBooks()).toHaveLength(1)
  const { words } = (await app.getBook(meta.id))!
  const state = app.getBookState(meta.id)
  expect(state.position).toBe(place - 2)
  expect(words[state.position]).toBe('storm')
  const { from, to } = state.highlights[0]!
  expect(words.slice(from, to + 1)).toEqual(old.slice(place, place + 3))
  await app.migrateLegacy()
  expect(await app.listBooks()).toHaveLength(1)
})

test('a different book with the same file name does not replace a copied one', async () => {
  const old = legacyBook('book.txt', 'the original story that I was reading'.split(' '))
  await seedLegacy({ [old.id]: old }, { places: { [old.id]: 3 } })
  const app = await start()
  await app.migrateLegacy()
  await app.addFile(txt('nothing in common with that other one'))
  expect(await app.listBooks()).toHaveLength(2)
  expect(app.getBookState(old.id).position).toBe(3)
})

// Backup

test('a backup restores progress on a new phone when the book is added', async () => {
  let app = await start()
  const { meta } = await app.addFile(fixture('epub2-ncx.epub'))
  app.updateBookState(meta.id, { position: 20, openedAt: 1000, highlights: [mark(1, 3)] })
  app.updateSettings({ wpm: 350 })
  const backup = await app.exportBackup()

  newPhone()
  app = await start()
  expect(await app.importBackup(backup)).toEqual({ books: 1, waiting: 1 })
  expect(app.useUserData.getState().settings.wpm).toBe(350)
  app = await start() // still waiting after closing the app
  await app.addFile(fixture('epub2-ncx.epub'))
  expect(app.getBookState(meta.id)).toMatchObject({ position: 20, highlights: [mark(1, 3)] })
  expect(app.getBookState(meta.id).waiting).toBeUndefined()
})

test('reading time is in the backup, and an older backup leaves the newer settings alone', async () => {
  let app = await start()
  app.addReadingTime(90, new Date(2026, 11, 31))
  app.addReadingTime(30, new Date(2026, 11, 31))
  const backup = await app.exportBackup()
  newPhone()
  app = await start()
  app.addReadingTime(60, new Date(2026, 11, 30))
  app.updateSettings({ theme: 'paper', goal: 30 })
  await app.importBackup(backup)
  expect(app.useUserData.getState().days).toEqual({ '2026-12-31': 120, '2026-12-30': 60 })

  const old = { app: 'cadence', version: 1, settings: { wpm: 300, gap: 0, follow: true, font: 'georgia' }, books: [] }
  app.updateSettings({ theme: 'paper', goal: 30 })
  await app.importBackup(JSON.stringify(old))
  app = await start()
  expect(app.useUserData.getState().settings).toMatchObject({ wpm: 300, follow: true, theme: 'paper', goal: 30 })
  expect(app.useUserData.getState().days).toEqual({ '2026-12-31': 120, '2026-12-30': 60 })
})

test('finished books count once a year, survive removing the book, and are in the backup', async () => {
  let app = await start()
  const { meta } = await app.addFile(fixture('epub2-ncx.epub'))
  app.setFinished(meta.id, true, new Date(2025, 5, 1).getTime())
  app.readAgain(meta.id)
  expect(app.getBookState(meta.id)).toMatchObject({ finished: false, position: 0 })
  app.setFinished(meta.id, true, new Date(2026, 5, 1).getTime())
  app.setFinished(meta.id, true, new Date(2026, 6, 1).getTime())
  const years = () => app.useUserData.getState().finished.map(({ at }) => new Date(at).getFullYear())
  expect(years()).toEqual([2025, 2026])
  const backup = await app.exportBackup()
  await app.removeBook(meta.id)
  app = await start()
  expect(years()).toEqual([2025, 2026])

  newPhone()
  app = await start()
  await app.importBackup(backup)
  await app.importBackup(backup)
  expect(years()).toEqual([2025, 2026])
  app.setFinished(meta.id, false) // marked by mistake
  expect(years()).toEqual([2025])
})

test('books finished before there was a list count on the day they were last open', async () => {
  localStorage.setItem('cadence:book:a', JSON.stringify({ finished: true, openedAt: 5000 }))
  localStorage.setItem('cadence:book:b', JSON.stringify({ finished: true, openedAt: 0 }))
  const app = await start()
  expect(app.useUserData.getState().finished).toEqual([{ id: 'a', at: 5000 }])
  app.readAgain('a')
  expect((await start()).useUserData.getState().finished).toEqual([{ id: 'a', at: 5000 }])
})

test('colour meanings are kept, also with an older backup', async () => {
  localStorage.setItem('cadence:settings', JSON.stringify({ goal: 30, meanings: { green: 'x'.repeat(99), red: 'no', blue: 4 } }))
  const app = await start()
  const { settings } = app.useUserData.getState()
  expect(settings.meanings).toEqual({ green: 'x'.repeat(24) })
  expect(settings).toMatchObject({ goalWeek: 210, goalMonth: 900 }) // follow from the daily goal
  await app.importBackup(JSON.stringify({ app: 'cadence', version: 1, settings: { wpm: 300 }, books: [] }))
  expect(app.useUserData.getState().settings.meanings.green).toHaveLength(24)
})

test('a backup of a book copied from the original app also finds its book', async () => {
  await seedLegacy({ [rich().id]: rich() }, { places: { [rich().id]: 100 } })
  let app = await start()
  await app.migrateLegacy()
  const backup = await app.exportBackup()

  newPhone()
  app = await start()
  await app.importBackup(backup)
  const { meta } = await app.addFile(fixture('epub3-rich.epub'))
  expect(Math.abs(app.getBookState(meta.id).position - 98)).toBeLessThanOrEqual(1)
  expect(Object.keys(app.useUserData.getState().books)).toEqual([meta.id])
})

test('restoring after only opening the book brings the place back', async () => {
  const app = await start()
  const { meta } = await app.addFile(fixture('epub2-ncx.epub'))
  app.updateBookState(meta.id, { position: 25, openedAt: 1000 })
  const backup = await app.exportBackup()
  app.updateBookState(meta.id, { position: 0, openedAt: 9000 })
  await app.importBackup(backup)
  expect(app.getBookState(meta.id).position).toBe(25)
})

test('restoring does not lose newer progress or highlights', async () => {
  const app = await start()
  const { meta } = await app.addFile(fixture('epub2-ncx.epub'))
  app.updateBookState(meta.id, { position: 5, openedAt: 1000, finished: true, highlights: [mark(1, 3)] })
  const backup = await app.exportBackup()
  app.updateBookState(meta.id, {
    position: 40, openedAt: 2000, finished: false, highlights: [mark(2, 5, 'blue'), mark(9, 9)],
  })
  await app.importBackup(backup)
  expect(app.getBookState(meta.id)).toMatchObject({
    position: 40, finished: true, highlights: [mark(2, 5, 'blue'), mark(9, 9)],
  })
})

test.each(['', '{}', 'null', '{"app":"cadence","version":2,"books":[]}'])(
  'rejects %j as a backup without changing anything',
  async (text) => {
    const app = await start()
    await expect(app.importBackup(text)).rejects.toMatchObject({ code: 'not-a-backup' })
    expect(Object.keys(localStorage)).toEqual([])
  },
)
