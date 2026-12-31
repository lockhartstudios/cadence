/**
 * Records what the original app (legacy/index.html) produces for every sample book,
 * so tests can prove the new code reads books the same way.
 * Run with `npm run golden`. Needs Google Chrome and internet: the original app uses CDNs.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const root = join(import.meta.dirname, '..')
const names = ['epub3-rich.epub', 'epub2-ncx.epub', 'spanish.epub', 'long.epub', 'outline.pdf', 'plain.txt']

const html = await readFile(join(root, 'legacy/index.html'))
const server = createServer((_, response) => {
  response.setHeader('content-type', 'text/html')
  response.end(html)
}).listen(0)
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.goto(`http://localhost:${(server.address() as AddressInfo).port}`)

const golden: Record<string, unknown> = {}
for (const name of names) {
  await page.setInputFiles('#file', join(root, 'tests/fixtures', name))
  await page.waitForFunction(() => document.querySelector('#info')?.textContent?.startsWith('Added 1'))
  // A string, because it uses the original page's own globals (db, load, go, delay).
  const json: string = await page.evaluate(`(async () => {
    say('')
    const keys = await db('readonly', s => s.getAllKeys())
    const b = await db('readonly', s => s.get(keys.find(k => k.startsWith(${JSON.stringify(name)}))))
    const out = { words: b.words, chapters: structuredClone(b.chapters), brk: b.brk ?? {}, fmt: b.fmt ?? {} }
    if (b.words.length < 10000) {
      load(b, 0)
      out.delays = b.words.map((_, n) => delay(n))
      out.focus = b.words.map((_, n) => { go(n); return $('a').textContent.length })
    }
    return JSON.stringify(out)
  })()`)
  const book = JSON.parse(json)
  golden[name] =
    book.words.length < 10000
      ? book
      : { wordCount: book.words.length, sha256: createHash('sha256').update(json).digest('hex') }
}
await writeFile(join(root, 'tests/golden/legacy.json'), JSON.stringify(golden) + '\n')
console.log(Object.keys(golden).join('\n'))
await browser.close()
server.close()
