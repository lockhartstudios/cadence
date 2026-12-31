import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { comparable, golden } from '../golden/compare'

/** Runs the compiled parsers in Chrome: the PDF worker and covers do not exist in unit tests. */
test.beforeEach(async ({ page }) => {
  await page.goto('http://localhost:4174/')
})

const parse = async (page: Page, name: string) => {
  await page.setInputFiles('input', join(import.meta.dirname, '../fixtures', name))
  return page.evaluate(() => window.parsePicked())
}

test('reads a PDF like the original app, in a worker', async ({ page }) => {
  const worker = page.waitForEvent('worker')
  const result = await parse(page, 'outline.pdf')
  expect((await worker).url()).toContain('pdf.worker')
  expect(comparable(result.book!)).toEqual(comparable(golden['outline.pdf']))
  expect(result.book!.title).toBe('outline')
  expect(result.cover).toMatch(/^data:image\/jpeg/)
})

test('makes a cover from an EPUB image', async ({ page }) => {
  const result = await parse(page, 'epub3-rich.epub')
  expect(result.cover).toMatch(/^data:image\/jpeg/)
})

test('explains why a file cannot be opened', async ({ page }) => {
  expect(await parse(page, 'drm.epub')).toEqual({ error: 'drm' })
  expect(await parse(page, 'damaged.epub')).toEqual({ error: 'damaged' })
})
