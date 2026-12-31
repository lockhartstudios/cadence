import { join } from 'node:path'
import { expect, test } from '@playwright/test'

/**
 * Uses the real original app to read a book, then opens the new code at the same address, as
 * will happen to today's users when the new version is published.
 */
const root = join(import.meta.dirname, '../..')
const site = 'http://localhost:4174'
const book = join(root, 'tests/fixtures/epub3-rich.epub')

test('someone who used the original app keeps their book, place and settings', async ({ page }) => {
  // Same address, original page. Its libraries come from this project, not from the internet.
  await page.route(`${site}/original`, (route) =>
    route.fulfill({ path: join(root, 'legacy/index.html'), contentType: 'text/html' }),
  )
  await page.route(/cdnjs|googleapis/, (route) =>
    route.request().url().includes('jszip')
      ? route.fulfill({ path: join(root, 'node_modules/jszip/dist/jszip.min.js') })
      : route.abort(),
  )
  await page.goto(`${site}/original`)
  await page.setInputFiles('#file', book)
  await expect(page.locator('#info')).toHaveText('Added 1 book.')
  await page.locator('.cell button').first().click()
  await page.selectOption('#ch', { label: '2. The Storm' })
  await page.evaluate("setHl(68, 70, '#98dd82'); $('wpm').value = 425; $('wpm').oninput()")

  await page.goto(site)
  expect(await page.evaluate(() => window.storage.migrateLegacy())).toEqual({ copied: 1 })
  const [copied] = await page.evaluate(() => window.storage.listBooks())
  expect(copied).toMatchObject({ title: 'The Lighthouse Clock', author: 'Cadence Samples', legacy: true })
  expect(copied!.cover).toMatch(/^data:image\/jpeg/)
  const before = await page.evaluate(() => window.storage.userData())
  expect(before.settings.wpm).toBe(425)
  expect(before.books[copied!.id]).toMatchObject({
    position: 67,
    chapter: '2. The Storm',
    highlights: [{ from: 68, to: 70, color: 'green' }],
  })

  // Adding the file again swaps the copy for the improved reading, at the same place.
  await page.setInputFiles('input', book)
  const { meta } = await page.evaluate(() => window.storage.addPicked())
  expect(await page.evaluate(() => window.storage.listBooks())).toHaveLength(1)
  const after = await page.evaluate(() => window.storage.userData())
  const { words } = (await page.evaluate((id) => window.storage.getBook(id), meta.id))!
  expect(words.slice(after.books[meta.id]!.position).slice(0, 3)).toEqual(['2.', 'The', 'Storm'])

  // The original still works, with its own data untouched.
  await page.goto(`${site}/original`)
  await expect(page.locator('.cell').first()).toContainText('The Lighthouse Clock')
  await expect(page.locator('.cell').first()).toContainText('% read')
})
