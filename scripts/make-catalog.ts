/**
 * Prepares the classics offered in Discover. Run with `npm run catalog`; needs internet once.
 *
 * The texts are in the public domain and come from Project Gutenberg. Its name, notices and licence
 * are taken out, as it asks of anyone who shares the bare text, and so are pictures and page numbers.
 * Before adding a book, check its rights record: a translation can be protected when the original is not.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
// @ts-expect-error: it has no types, and only this script uses it directly
import { JSDOM } from 'jsdom'
import JSZip from 'jszip'
import { CATALOG } from '../src/catalog/books.ts'
import { epub3, zip } from './make-fixtures.ts'

const OUT_DIR = join(import.meta.dirname, '../public/catalog')
const CACHE = join(import.meta.dirname, '../node_modules/.cache/gutenberg')

/** Number in Project Gutenberg, which headings start a chapter, and what the printer added after the end. */
const SOURCES: Record<string, [number, RegExp, RegExp?]> = {
  alice: [11, /^CHAPTER/],
  time: [35, /^([IVX]+\. |Epilogue)/],
  jekyll: [43, /^(?!The Strange Case|by |Contents)/],
  island: [120, /^[IVX]+ /],
  frank: [84, /^(Letter|Chapter) /],
  drac: [345, /^(CHAPTER|NOTE)/, /^THE END/],
  sher: [1661, /^[IVX]+\. \S/],
  pride: [1342, /CHAPTER ?[IVXL]+/i, /CHISWICK/],
  jane: [1260, /^(PREFACE|CHAPTER)/],
  moby: [2701, /^(ETYMOLOGY|EXTRACTS\. \(|CHAPTER|Epilogue)/],
  quij: [2000, /^(PRÓLOGO|Capítulo)/i],
  nela: [17340, /^-[IVX]+-/],
}
const PICTURES = '#pg-header, #pg-footer, img, svg, script, style, .caption, .x-ebookmaker-pageno, .pagenum, .fig, .figcenter'
const INLINE = /^(I|EM|B|STRONG|BR)$/
const BLOCK = /^(P|H[1-6]|LI|BLOCKQUOTE)$/

const { DOMParser, XMLSerializer, Node } = new JSDOM().window as typeof globalThis
const parse = (text: string) =>
  new DOMParser().parseFromString(text.replace(/<(a|span|div|p|td)\b([^>]*)\/>/g, '<$1$2></$1>'), 'text/html')

async function download(id: number): Promise<Uint8Array> {
  const file = join(CACHE, `${id}.epub`)
  try {
    return await readFile(file)
  } catch {
    const response = await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.epub`)
    if (!response.ok) throw new Error(`Book ${id}: HTTP ${response.status}`)
    const data = new Uint8Array(await response.arrayBuffer())
    await mkdir(CACHE, { recursive: true })
    await writeFile(file, data)
    return data
  }
}

const SMALL = /^(of|the|a|an|and|in|to|at|with|on|by|for)$/i
/** "CHAPTER II. THE BLACK SPOT" is tiring in a list; "Chapter II. The Black Spot" is not. */
function tidyTitle(title: string): string {
  const text = title.replace(/^-([IVXL]+)-/, '$1.').replace(/^.*?CHAPTER ?([IVXL]+)/i, 'Chapter $1').replace('—CONCLUSION', '. Conclusion')
  return text
    .split(' ')
    .map((word, n) => {
      if (!/\p{Lu}{2}/u.test(word) || /^[IVXL]+([.,—]|$)/.test(word)) return word
      if (n && SMALL.test(word) && !/[.!?]$/.test(text.split(' ')[n - 1]!)) return word.toLowerCase()
      return word.toLowerCase().replace(/\p{L}/u, (letter) => letter.toUpperCase())
    })
    .join(' ')
}

/** Keeps paragraphs and emphasis; drops everything else around them. */
function simplify(root: Element): Element[] {
  root.querySelectorAll('.letra, .dropcap').forEach((capital) => {
    if (capital.tagName !== 'SPAN') return
    // "W" + "HEN Jane": a drawn capital and the rest of its word.
    const letter = capital.textContent!.trim()
    const next = capital.nextSibling
    if (next && next.nodeType === Node.TEXT_NODE)
      next.textContent = letter + next.textContent!.replace(/^\p{Lu}+/u, (rest) => rest.toLowerCase())
    capital.remove()
  })
  root.querySelectorAll(PICTURES).forEach((e) => e.remove())
  root.querySelectorAll('[id^="img_"]').forEach((e) => e.remove())
  root.querySelectorAll('br').forEach((br) => br.after(' '))

  const out: Element[] = []
  const doc = root.ownerDocument
  let open: Element | undefined
  const into = (node: Node, parent: Element | undefined) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (!parent && !child.textContent!.trim()) continue
        const text = child.textContent!.replace(/\s+/g, ' ')
        ;(parent ?? (open ??= start('p'))).append(text)
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const element = child as Element
        if (INLINE.test(element.tagName)) {
          const copy = doc.createElement(element.tagName)
          into(element, copy)
          ;(parent ?? (open ??= start('p'))).append(copy)
        } else if (BLOCK.test(element.tagName) || /^(TR|PRE)$/.test(element.tagName)) {
          open = undefined
          if (element.tagName === 'BLOCKQUOTE' || (element.tagName === 'LI' && element.querySelector('p'))) into(element, undefined)
          else into(element, start(/^H/.test(element.tagName) ? element.tagName : 'p'))
          open = undefined
        } else into(element, parent)
      }
    }
  }
  const start = (tag: string) => {
    const element = doc.createElement(tag)
    out.push(element)
    return element
  }
  into(root, undefined)
  return out.filter((e) => e.textContent!.trim())
}

async function build(id: string): Promise<Uint8Array> {
  const book = CATALOG.find((b) => b.id === id)!
  const [number, isChapter, isEnd] = SOURCES[id]!
  const source = await JSZip.loadAsync(await download(number))
  const read = (path: string) => source.file(path)!.async('string')
  const opf = await read('OEBPS/content.opf')
  const hrefs = new Map(
    [...opf.matchAll(/<item [^>]*>/g)].map(([tag]) => [/ id="([^"]+)"/.exec(tag)![1], /href="([^"]+)"/.exec(tag)![1]]),
  )
  const chapters: { title: string; body: string }[] = []
  const serializer = new XMLSerializer()
  const xml = (e: Element) => serializer.serializeToString(e).replace(/ xmlns="[^"]*"/g, '')
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  reading: for (const [, ref] of opf.matchAll(/<itemref[^>]*idref="([^"]+)"/g)) {
    const doc = parse(await read(`OEBPS/${hrefs.get(ref)}`))
    for (const element of simplify(doc.body)) {
      const text = element.textContent!.replace(/\s+/g, ' ').trim()
      if (chapters.length && isEnd?.test(text)) break reading
      if (/^H[1-3]$/.test(element.tagName) && isChapter.test(text)) {
        chapters.push({ title: escape(tidyTitle(text)), body: '' })
      } else if (chapters.length) {
        const heading = /^H/.test(element.tagName)
        if (heading && /^PART /.test(text)) continue // the chapters carry on counting across parts
        chapters.at(-1)!.body += heading ? `<h3>${escape(text)}</h3>` : xml(element)
      }
    }
  }
  const files = epub3(escape(book.title), escape(book.author), book.language, chapters)
  const details = `<dc:date>${book.year}</dc:date><dc:subject>${book.genre}</dc:subject>`
  files['OEBPS/content.opf'] = (files['OEBPS/content.opf'] as string)
    .replace(/(<dc:identifier id="id">)[^<]*/, `$1cadence-classic-${id}`)
    .replace('</dc:language>', `</dc:language>${details}`)
  for (const [path, text] of Object.entries(files)) {
    const at = /gutenberg/i.exec(String(text))
    if (at) throw new Error(`${id}: ${path} still says "${String(text).slice(at.index - 80, at.index + 80)}"`)
  }
  console.log(`${id}: ${chapters.length} chapters, first "${chapters[0]!.title}", last "${chapters.at(-1)!.title}"`)
  return zip(files)
}

await mkdir(OUT_DIR, { recursive: true })
for (const { id } of CATALOG) await writeFile(join(OUT_DIR, `${id}.epub`), await build(id))
