// The "legacy" build supports phones that are a few years old.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { normalizeChapters, type Chapter, type ParsedBook } from '../core/book'
import { cleanText, tokenize } from '../core/tokenizer'
import { ImportError } from './errors'

// Reading happens in a worker, so the screen does not freeze.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const COVER_WIDTH = 240

export type Progress = (done: number, total: number) => void

interface TextItem {
  str: string
  height: number
  hasEOL: boolean
}

/** Page text without note numbers: digits clearly smaller than the rest of the page. */
function pageText(items: TextItem[]): string {
  const heights = items
    .filter((item) => item.str.trim())
    .map((item) => item.height)
    .sort((a, b) => a - b)
  const usual = heights[heights.length >> 1] ?? 0
  return items
    .map((item) => {
      const note = /^\s*[\d,*\u2020\u2021]+\s*$/.test(item.str) && item.height < usual * 0.8
      return (note ? '' : cleanText(item.str)) + (item.hasEOL ? ' ' : '')
    })
    .join('')
    .replace(/(\p{L})- (\p{Ll})/gu, '$1$2') // words cut at the end of a line
}

export async function parsePdf(data: ArrayBuffer, onProgress?: Progress): Promise<ParsedBook> {
  const task = pdfjs.getDocument({ data })
  try {
    const pdf = await task.promise
    const words: string[] = []
    const pageStarts: number[] = []
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress?.(n, pdf.numPages)
      pageStarts.push(words.length)
      const page = await pdf.getPage(n)
      const { items } = await page.getTextContent()
      const text = pageText(items.filter((item): item is typeof item & TextItem => 'str' in item))
      for (const word of tokenize(text).words) words.push(word)
      page.cleanup()
    }

    const chapters: Chapter[] = []
    type Outline = Awaited<ReturnType<typeof pdf.getOutline>>
    const walk = async (list: Outline, depth: number) => {
      for (const entry of list ?? []) {
        try {
          const dest = typeof entry.dest === 'string' ? await pdf.getDestination(entry.dest) : entry.dest
          const target: unknown = dest?.[0]
          const index = typeof target === 'number' ? target : await pdf.getPageIndex(target as never)
          const start = pageStarts[index]
          if (start !== undefined) chapters.push({ title: entry.title.trim(), start, depth })
        } catch {
          // An entry that points nowhere is skipped; the rest are still useful.
        }
        await walk(entry.items as Outline, depth + 1)
      }
    }
    await walk(await pdf.getOutline(), 0)
    if (!chapters.length) pageStarts.forEach((start, n) => chapters.push({ title: `Page ${n + 1}`, start }))

    const info = (await pdf.getMetadata().catch(() => null))?.info as { Author?: unknown }
    return {
      words,
      brk: {},
      fmt: {},
      chapters: normalizeChapters(chapters),
      title: '', // PDF titles are often junk, so the file name is used
      author: typeof info?.Author === 'string' ? info.Author.trim() : '',
      covers: await firstPage(pdf),
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw new ImportError('password', error)
    throw error
  } finally {
    await task.destroy()
  }
}

async function firstPage(pdf: pdfjs.PDFDocumentProxy): Promise<Blob[]> {
  try {
    const page = await pdf.getPage(1)
    const viewport = page.getViewport({ scale: COVER_WIDTH / page.getViewport({ scale: 1 }).width })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, viewport }).promise
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.8))
    return blob ? [blob] : []
  } catch {
    return []
  }
}
