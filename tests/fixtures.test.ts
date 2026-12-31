// @vitest-environment node
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { buildFixtures } from '../scripts/make-fixtures'
import { samples } from '../src/dev/samples'

const dir = join(import.meta.dirname, 'fixtures')
const fixtures = await buildFixtures()

test('files on disk match the generator (if not, run `npm run fixtures`)', async () => {
  expect((await readdir(dir)).sort()).toEqual(Object.keys(fixtures).sort())
  for (const [name, data] of Object.entries(fixtures)) {
    expect(Buffer.compare(await readFile(join(dir, name)), data), name).toBe(0)
  }
})

test('every fixture is offered in the development panel', () => {
  expect(samples.map((s) => s.file).sort()).toEqual(Object.keys(fixtures).sort())
})

test('every file listed in an EPUB manifest exists', async () => {
  for (const name of ['epub3-rich.epub', 'epub2-ncx.epub', 'spanish.epub', 'long.epub', 'drm.epub']) {
    const zip = await JSZip.loadAsync(fixtures[name]!)
    expect(Object.keys(zip.files)[0], name).toBe('mimetype')
    const opf = await zip.file('OEBPS/content.opf')!.async('string')
    const hrefs = [...opf.matchAll(/<item [^>]*href="([^"]+)"/g)].map((m) => decodeURIComponent(m[1]!))
    expect(hrefs.length).toBeGreaterThan(1)
    for (const href of hrefs) expect(zip.file(`OEBPS/${href}`), `${name}: ${href}`).not.toBeNull()
  }
})

test('the damaged EPUB cannot be opened', async () => {
  await expect(JSZip.loadAsync(fixtures['damaged.epub']!)).rejects.toThrow()
})
