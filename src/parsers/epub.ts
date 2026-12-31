import JSZip from 'jszip'
import { BOLD, ITALIC, normalizeChapters, type BookDetails, type Chapter, type ParsedBook } from '../core/book'
import { cleanText, tokenize } from '../core/tokenizer'
import { ImportError } from './errors'

interface Item {
  path: string
  type: string
  properties: string
}

const MAX_COVER_CANDIDATES = 5
const BLOCK = /^(p|div|h\d|li|br|tr|td|section|blockquote)$/
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i

const decode = (text: string) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text // a stray "%" in a file name
  }
}

/** Resolves an href against the file that contains it: "path/in/zip.xhtml#anchor". */
function resolve(href: string, base: string): string {
  const url = new URL(href, 'http://x/' + base.split('/').map(encodeURIComponent).join('/'))
  return decode(url.pathname.slice(1)) + decode(url.hash)
}

const withoutAnchor = (path: string) => path.split('#')[0]!

const parseXml = (text: string) => new DOMParser().parseFromString(text, 'application/xml')

/**
 * Chapters are read as HTML because many books are not valid XML. HTML ignores the slash in
 * `<title/>` or `<a id="x"/>`, and an open <title> would swallow the chapter, so close them first.
 */
function parseHtml(text: string): Document {
  const closed = text.replace(/<([a-z][\w:-]*)((?:\s[^<>]*)?)\/>/gi, (tag, name: string, attributes: string) =>
    VOID.test(name) ? tag : `<${name}${attributes}></${name}>`,
  )
  return new DOMParser().parseFromString(closed, 'text/html')
}

/** Footnote markers and footnote bodies, which would interrupt the reading. */
function isNote(node: Element): boolean {
  const role = `${node.getAttribute('epub:type') ?? ''} ${node.getAttribute('role') ?? ''}`
  if (/noteref|footnote|endnote|rearnote|biblioref/.test(role)) return true
  const tag = node.tagName.toLowerCase()
  const internalLink =
    tag === 'a' && (node.getAttribute('href') ?? '').includes('#') && !node.closest('h1,h2,h3')
  return (
    (tag === 'sup' || internalLink) &&
    /^\s*[[(]?(\d{1,3}|[*\u2020\u2021\u00a7]+)[\])]?\s*$/.test(node.textContent ?? '')
  )
}

/** Plain text of a chapter plus the character positions of anchors, blocks and emphasis. */
function extract(body: Element) {
  let text = ''
  const anchors: { id: string; at: number }[] = []
  const blocks: { at: number; tag: string; open: boolean }[] = []
  const styles: { from: number; to: number; flag: number }[] = []

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      text += cleanText((node as Text).data)
      return
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return
    const element = node as Element
    const tag = element.tagName.toLowerCase()
    if (/^(script|style|nav)$/.test(tag) || isNote(element)) return

    const block = BLOCK.test(tag)
    if (block) {
      text += ' '
      blocks.push({ at: text.length, tag, open: true })
    }
    if (element.id) anchors.push({ id: element.id, at: text.length })
    const from = text.length
    element.childNodes.forEach(walk)
    const flag = /^(em|i)$/.test(tag) ? ITALIC : /^(strong|b)$/.test(tag) ? BOLD : 0
    if (flag) styles.push({ from, to: text.length, flag })
    if (block) {
      text += ' '
      blocks.push({ at: text.length, tag: 'p', open: false })
    }
  }
  walk(body)
  return { text, anchors, blocks, styles }
}

/** How many sorted numbers are below `value`. */
function countBelow(sorted: number[], value: number): number {
  let low = 0
  let high = sorted.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (sorted[middle]! < value) low = middle + 1
    else high = middle
  }
  return low
}

export async function parseEpub(data: ArrayBuffer): Promise<ParsedBook> {
  const zip = await JSZip.loadAsync(data)
  const read = async (path: string) => (await zip.file(path)?.async('string')) ?? null
  const readHtml = async (path: string) => {
    const text = await read(path)
    return text === null ? null : parseHtml(text)
  }

  const container = await read('META-INF/container.xml')
  const opfPath = container && parseXml(container).querySelector('rootfile')?.getAttribute('full-path')
  const opfText = opfPath && (await read(opfPath))
  if (!opfPath || !opfText) throw new ImportError('damaged')
  const opf = parseXml(opfText)

  const items = new Map<string, Item>()
  opf.querySelectorAll('manifest > item').forEach((element) => {
    items.set(element.id, {
      path: resolve(element.getAttribute('href') ?? '', opfPath),
      type: element.getAttribute('media-type') ?? '',
      properties: element.getAttribute('properties') ?? '',
    })
  })
  const all = [...items.values()]
  const spine = [...opf.querySelectorAll('spine > itemref')]
    .map((element) => items.get(element.getAttribute('idref') ?? ''))
    .filter((item) => item !== undefined)

  // Shops add these files to locked books. encryption.xml alone may only cover the fonts.
  if (zip.file('META-INF/rights.xml') || zip.file('META-INF/sinf.xml')) throw new ImportError('drm')
  const encryption = await read('META-INF/encryption.xml')
  if (encryption) {
    const locked = [...parseXml(encryption).getElementsByTagNameNS('*', 'CipherReference')].map((e) =>
      decode(e.getAttribute('URI') ?? ''),
    )
    if (spine.some((item) => locked.includes(item.path))) throw new ImportError('drm')
  }

  const words: string[] = []
  const brk: ParsedBook['brk'] = {}
  const fmt: ParsedBook['fmt'] = {}
  /** Word index of every chapter file and of every "file#anchor". */
  const marks = new Map<string, number>()

  for (const { path } of spine) {
    const doc = await readHtml(path)
    if (!doc) continue
    const { text, anchors, blocks, styles } = extract(doc.body)
    const tokens = tokenize(text)
    const first = words.length
    const wordAt = (at: number) => first + countBelow(tokens.starts, at)

    marks.set(path, first)
    for (const { id, at } of anchors) marks.set(`${path}#${id}`, wordAt(at))
    brk[first] = 'p'
    for (const { at, tag, open } of blocks) {
      const n = wordAt(at)
      if (open || !brk[n]) brk[n] = tag
    }
    for (const { from, to, flag } of styles) {
      for (let n = wordAt(from); n < wordAt(to); n++) fmt[n] = (fmt[n] ?? 0) | flag
    }
    for (const word of tokens.words) words.push(word)
  }

  const chapters = await readContents()
  const info = (name: string) => opf.getElementsByTagName(`dc:${name}`)[0]?.textContent?.trim() ?? ''
  return {
    words,
    brk,
    fmt,
    chapters: normalizeChapters(chapters),
    title: info('title'),
    author: info('creator'),
    ...details(),
    covers: await findCovers(),
  }

  function details(): BookDetails {
    const year = Number(/^-?\d{4}/.exec(info('date'))?.[0])
    // Descriptions often carry HTML written as text.
    const about = parseHtml(info('description')).body.textContent!.replace(/\s+/g, ' ').trim()
    return {
      ...(info('language') && { language: info('language') }),
      ...(about && { about }),
      ...(info('subject') && { genre: info('subject') }),
      ...(year > 0 && { year }),
    }
  }

  async function readContents(): Promise<Chapter[]> {
    const found: Chapter[] = []
    const add = (title: string, href: string, base: string, depth: number) => {
      const path = resolve(href, base)
      const start = marks.get(path) ?? marks.get(withoutAnchor(path))
      if (start !== undefined && title.trim()) found.push({ title: title.trim(), start, depth })
    }
    /** Ancestors of the same kind, not counting the entry's own. */
    const depthOf = (element: Element, tag: string) => {
      let depth = -1
      for (let e: Element | null = element; e; e = e.parentElement) if (e.tagName.toLowerCase() === tag) depth++
      return Math.max(0, depth)
    }

    const nav = all.find((item) => item.properties.split(/\s+/).includes('nav'))
    const navDoc = nav && (await readHtml(nav.path))
    if (navDoc) {
      const navs = [...navDoc.querySelectorAll('nav')]
      const toc = navs.find((n) => n.getAttribute('epub:type') === 'toc') ?? navs[0]
      toc?.querySelectorAll('a[href]').forEach((a) => {
        add(a.textContent ?? '', a.getAttribute('href')!, nav.path, depthOf(a, 'li'))
      })
    }

    const ncx = all.find((item) => item.type === 'application/x-dtbncx+xml')
    const ncxText = !found.length && ncx && (await read(ncx.path))
    if (ncxText) {
      parseXml(ncxText)
        .querySelectorAll('navPoint')
        .forEach((point) => {
          const title = point.querySelector('navLabel text')?.textContent ?? ''
          const href = point.querySelector('content')?.getAttribute('src')
          if (href) add(title, href, ncx.path, depthOf(point, 'navpoint'))
        })
    }

    if (!found.length) {
      const files = [...marks].filter(([path]) => !path.includes('#'))
      files.forEach(([, start], n) => found.push({ title: `Section ${n + 1}`, start }))
    }
    return found
  }

  async function findCovers(): Promise<Blob[]> {
    const isImage = (item: Item | undefined) => !!item && item.type.startsWith('image/')
    const coverId = opf.querySelector('meta[name="cover"]')?.getAttribute('content') ?? ''
    const candidates = [
      all.find((item) => item.properties.split(/\s+/).includes('cover-image')),
      items.get(coverId),
      ...all.filter((item) => isImage(item) && /cover/i.test(item.path)),
    ]
    for (const { path } of spine.slice(0, 3)) {
      const image = (await readHtml(path))?.querySelector('img, image')
      const src = image && ['src', 'xlink:href', 'href'].map((a) => image.getAttribute(a)).find(Boolean)
      if (src) candidates.push(all.find((item) => item.path === resolve(src, path)))
    }
    const covers: Blob[] = []
    for (const item of new Set(candidates)) {
      const file = isImage(item) && zip.file(item!.path)
      if (file && covers.length < MAX_COVER_CANDIDATES)
        covers.push(new Blob([await file.async('arraybuffer')], { type: item!.type }))
    }
    return covers
  }
}
