import { parseFile } from '../../../src/parsers'
import { makeCover } from '../../../src/parsers/cover'
import { ImportError } from '../../../src/parsers/errors'

async function parsePicked() {
  const file = document.querySelector('input')!.files![0]!
  try {
    const { covers, ...book } = await parseFile(file)
    return { book, cover: await makeCover(covers) }
  } catch (error) {
    if (error instanceof ImportError) return { error: error.code }
    throw error
  }
}

declare global {
  interface Window {
    parsePicked: typeof parsePicked
  }
}
window.parsePicked = parsePicked
