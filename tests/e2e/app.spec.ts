import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const fixture = (name: string) => join(import.meta.dirname, '../fixtures', name)
const errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
})
test.afterEach(() => expect(errors).toEqual([]))

const status = (page: Page) => page.getByRole('status').first()
const stage = (page: Page) => page.getByRole('button', { name: 'Word area' })
const text = (page: Page) => page.getByRole('region', { name: 'Book text' })

async function add(page: Page, ...names: string[]) {
  await page.getByRole('button', { name: 'Add books or text' }).click()
  await page.getByLabel('Add books', { exact: true }).setInputFiles(names.map(fixture))
  await expect(status(page)).toContainText(/Added|already/)
}
async function open(page: Page, title: string) {
  await page.getByRole('link', { name: title }).first().click()
  await expect(stage(page)).toBeVisible()
}
/** Where a word of the book text is on the screen. */
const place = (page: Page, word: string) =>
  text(page).evaluate((box, word) => {
    const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const at = texts.currentNode.textContent!.indexOf(word)
      if (at < 0) continue
      const range = document.createRange()
      range.setStart(texts.currentNode, at)
      range.setEnd(texts.currentNode, at + word.length)
      texts.currentNode.parentElement!.scrollIntoView({ block: 'nearest' })
      const { x, y, width, height } = range.getBoundingClientRect()
      return { left: x + 2, right: x + width - 2, x: x + width / 2, y: y + height / 2 }
    }
    throw new Error(`"${word}" is not in the text`)
  }, word)

test('adds a book, reads it, and keeps the place after closing', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await expect(status(page)).toHaveText('Added 1 book.')
  await expect(page.getByText('Not started')).toBeVisible()
  await open(page, 'The Lighthouse Clock')
  await expect(stage(page)).toHaveText('1.')
  await expect(page.getByText('Added 1 book.')).toBeHidden() // old news here

  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(stage(page)).not.toHaveText(/^(1\.|The|Arrival)$/) // it moves on by itself
  await stage(page).click()
  await page.getByRole('button', { name: 'Exit full screen' }).click()
  const word = await stage(page).textContent()
  await page.reload()
  await expect(stage(page)).toHaveText(word!)

  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: 'Continue reading' })).toBeVisible()
  await page.goBack()
  await expect(stage(page)).toHaveText(word!)
})

test('says why some files could not be added', async ({ page }) => {
  await add(page, 'drm.epub', 'plain.txt', 'damaged.epub', 'outline.pdf')
  await expect(status(page)).toContainText('Added 2 books.')
  await expect(status(page)).toContainText('drm.epub: This book is copy-protected')
  await expect(status(page)).toContainText('damaged.epub: This file is damaged')
})

test('fixed: spaces can be typed in the search box after opening a book', async ({ page }) => {
  await add(page, 'epub3-rich.epub', 'spanish.epub')
  await open(page, 'The Lighthouse Clock')
  await page.getByRole('link', { name: 'Search' }).click()
  await page.getByRole('searchbox').pressSequentially('the light')
  await expect(page.getByRole('searchbox')).toHaveValue('the light')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('space plays and pauses in the reader', async ({ page }) => {
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await page.keyboard.press('Space')
  await expect(text(page)).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible()
})

test('starts from a tapped word', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await page.getByLabel('Chapter', { exact: true }).selectOption({ label: '2. The Storm' })
  await page.getByRole('button', { name: 'Choose starting word' }).click()
  const { x, y } = await place(page, 'crack')
  await page.touchscreen.tap(x, y)
  await expect(stage(page)).toHaveText('crack')
  await expect(text(page)).toBeHidden()
})

test('highlights a selection, lists it, returns to it and removes it', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await page.getByRole('button', { name: 'Choose starting word' }).click()
  const from = await place(page, 'reached')
  const to = await place(page, 'lighthouse')
  // From the middle of one word to the middle of another: whole words are taken.
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 5 })
  await page.mouse.up()
  await page.screenshot({ path: 'test-results/selection.png' })
  await page.getByRole('button', { name: 'Green' }).click()
  await expect(page.locator('[data-highlight=green]').first()).toHaveText('reached the lighthouse')
  await page.screenshot({ path: 'test-results/highlight.png' })

  // Tapping it brings the colours back.
  const again = await place(page, 'reached')
  await page.mouse.click(again.x, again.y)
  await page.getByRole('button', { name: 'Underline' }).click()
  await expect(page.locator('[data-highlight=underline]').first()).toHaveText('reached the lighthouse')

  await page.reload()
  await page.getByRole('button', { name: 'Highlights' }).click()
  const list = page.getByRole('dialog')
  await expect(list).toContainText('Today')
  await list.getByRole('button', { name: 'reached the lighthouse' }).click()
  await expect(stage(page)).not.toHaveText(/^(1\.|The|Arrival)$/) // it moves on by itself
  await page.getByRole('button', { name: 'Highlights' }).click()
  await list.getByRole('button', { name: 'Remove' }).click()
  await expect(list).toContainText('No highlights yet')
})

test('settings apply at once and are remembered', async ({ page }) => {
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel(/^Speed/).fill('600')
  await page.getByLabel('Font').selectOption('Georgia')
  await page.getByLabel('Show book text').uncheck()
  await page.screenshot({ path: 'test-results/settings.png' })
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(stage(page)).toHaveCSS('font-family', /^Georgia/)
  await stage(page).click()
  await expect(page.getByText('600 wpm')).toBeVisible()
  await expect(text(page)).toBeHidden()
  await page.getByRole('button', { name: 'Faster +' }).click()
  await expect(page.getByText('625 wpm')).toBeVisible()
})

test('a saved backup can be restored', async ({ page }) => {
  // As on a computer; sharing it from a phone is in phone.spec.ts.
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.reload()
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await page.getByLabel('Chapter', { exact: true }).selectOption({ label: 'Leaves' })
  await page.getByRole('button', { name: 'Settings' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save backup' }).click()
  const file = await (await download).path()
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(stage(page)).toHaveText('Seeds')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Restore backup').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(file),
  })
  await expect(page.getByText('Backup restored: 1 book.')).toBeVisible()
  await expect(stage(page)).toHaveText('Leaves')
})

test('removing a book needs two taps', async ({ page }) => {
  await add(page, 'plain.txt')
  await page.getByRole('button', { name: 'Mark as read' }).click()
  await expect(page.getByText('✓ Read')).toBeVisible()
  await page.getByRole('button', { name: 'Remove' }).click()
  await page.getByRole('button', { name: 'Tap again to remove' }).click()
  await expect(page.getByText('Your bookcase is empty')).toBeVisible()
})

test('pasted text opens ready to read', async ({ page }) => {
  await page.getByRole('button', { name: 'Add books or text' }).click()
  await page.getByRole('button', { name: 'Paste text' }).click()
  await page.getByLabel('Text to read').fill('Hello there, reader.')
  await page.getByRole('button', { name: 'Read this text' }).click()
  await expect(stage(page)).toHaveText('Hello')
})

test('keeps the speed on a slow phone with the text visible', async ({ page, browserName }) => {
  await add(page, 'long.epub')
  await open(page, 'The Very Long Walk')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel(/^Speed/).fill('900')
  await page.getByLabel(/^Pause after/).fill('0')
  await page.keyboard.press('Escape')
  // Only Chrome can pretend to be six times slower; Safari runs at full speed.
  const slowDown = async (rate: number) => {
    if (browserName !== 'chromium') return
    const phone = await page.context().newCDPSession(page)
    await phone.send('Emulation.setCPUThrottlingRate', { rate })
  }
  await slowDown(6)
  const position = () =>
    page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('cadence:book:'))![1]).position)
  await stage(page).click()
  await page.waitForTimeout(6000)
  await page.evaluate(() => document.querySelector<HTMLElement>('[aria-label="Word area"]')!.click())
  // 90 plain words in 6 s; commas and long words take a little more.
  expect(await position()).toBeGreaterThan(75)
  await slowDown(1)
  await page.screenshot({ path: 'test-results/reading.png' })
})
