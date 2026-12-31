import { parseFile } from '../../../src/parsers'
import { makeCover } from '../../../src/parsers/cover'
import { ImportError } from '../../../src/parsers/errors'
import { addFile, getBook, listBooks } from '../../../src/storage/library'
import { migrateLegacy } from '../../../src/storage/migrateLegacy'
import { useUserData } from '../../../src/storage/userData'

const picked = () => document.querySelector('input')!.files![0]!

async function parsePicked() {
  try {
    const { covers, ...book } = await parseFile(picked())
    return { book, cover: await makeCover(covers) }
  } catch (error) {
    if (error instanceof ImportError) return { error: error.code }
    throw error
  }
}

const storage = {
  migrateLegacy,
  addPicked: () => addFile(picked()),
  getBook,
  listBooks,
  userData: () => useUserData.getState(),
}

declare global {
  interface Window {
    parsePicked: typeof parsePicked
    storage: typeof storage
  }
}
window.parsePicked = parsePicked
window.storage = storage
