import { addFile, addText } from '../storage/library'
import { checkSpace, protectStorage } from '../storage/space'
import { strings } from '../strings'
import { errorText } from './errorText'
import { refreshLibrary, setNotice, useLibrary } from './library'
import { goTo, paths } from './route'

const BOOK_FILE = /\.(epub|pdf|txt)$/i

async function finish(messages: string[]): Promise<void> {
  await refreshLibrary()
  void protectStorage()
  if ((await checkSpace()).low) messages.push(strings.lowSpace)
  setNotice(messages.join('\n'))
  useLibrary.setState({ importing: false })
}

/** Adds files one by one; one that fails does not stop the rest. */
export async function importFiles(files: File[], fromFolder = false): Promise<void> {
  // A folder can hold anything. A file picked on purpose is always tried, whatever its name.
  const books = fromFolder ? files.filter((file) => BOOK_FILE.test(file.name)) : files
  if (!books.length) return setNotice(strings.add.noBooks)

  useLibrary.setState({ importing: true })
  goTo(paths.library)
  let added = 0
  let existing = 0
  const problems: string[] = []
  for (const [n, file] of books.entries()) {
    const progress = strings.add.adding(n + 1, books.length, file.name)
    setNotice(progress)
    try {
      const result = await addFile(file, (page, pages) =>
        setNotice(`${progress} (${strings.add.page(page, pages)})`),
      )
      if (result.added) added++
      else existing++
    } catch (error) {
      problems.push(`${file.name}: ${errorText(error)}`)
    }
  }
  const summary = [added || !existing ? strings.add.added(added) : '', existing ? strings.add.existing(existing) : '']
  await finish([summary.filter(Boolean).join(' '), ...problems])
}

/** Adds pasted text and opens it. */
export async function importText(text: string): Promise<void> {
  try {
    const { meta } = await addText(text)
    await finish([])
    goTo(paths.read(meta.id))
  } catch (error) {
    setNotice(errorText(error))
  }
}
