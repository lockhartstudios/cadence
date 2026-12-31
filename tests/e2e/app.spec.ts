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
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(stage(page)).toBeVisible()
}
async function goToChapter(page: Page, title: string) {
  await page.getByRole('button', { name: /^Chapter:/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: title }).click()
}
const showText = (page: Page) => page.getByRole('button', { name: 'Show text' }).click()
async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Themes & text' }).click()
  await page.getByRole('button', { name: 'More settings' }).click()
}
const back = (page: Page) => page.getByRole('button', { name: 'Back' }).click()
/** Drags over the text, from the middle of one word to the middle of another. */
async function select(page: Page, first: string, last: string) {
  const from = await place(page, first)
  const to = await place(page, last)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 5 })
  await page.mouse.up()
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
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  const word = await stage(page).textContent()
  await page.reload()
  await expect(stage(page)).toHaveText(word!)

  // Back goes through the screens in order, also after a reload.
  await back(page)
  await expect(page.getByRole('heading', { name: 'The Lighthouse Clock' })).toBeVisible()
  await back(page)
  await expect(page.getByRole('heading', { name: 'Library', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: 'Continue reading' })).toBeVisible()
  await page.getByRole('link', { name: 'Continue', exact: true }).click()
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
  await back(page)
  await page.getByRole('link', { name: 'Search' }).click()
  await page.getByRole('searchbox').pressSequentially('the light')
  await expect(page.getByRole('searchbox')).toHaveValue('the light')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('space plays and pauses in the reader', async ({ page }) => {
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('fixed: space works from the moment the word appears', async ({ page }) => {
  await add(page, 'epub2-ncx.epub')
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-testid=focus]')) return
      observer.disconnect()
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }))
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await open(page, 'An Accidental Garden')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 2000 })
})

test('starts from a tapped word', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await goToChapter(page, '2. The Storm')
  await showText(page)
  const { x, y } = await place(page, 'crack')
  await page.touchscreen.tap(x, y)
  await expect(stage(page)).toHaveText('crack')

  // The same on the full page; playing goes back to one word.
  await page.getByRole('button', { name: 'Full page' }).click()
  await expect(stage(page)).toBeHidden()
  const other = await place(page, 'wind')
  await page.touchscreen.tap(other.x, other.y)
  await page.getByRole('button', { name: 'Back to one word' }).click()
  await expect(stage(page)).toHaveText('wind')
  await page.getByRole('button', { name: 'Hide text' }).click()
  await expect(text(page)).toBeHidden()
})

/** The word being read is drawn apart, so a highlight can be in several pieces. */
const highlighted = async (page: Page, color: string) =>
  (await page.locator(`[data-highlight=${color}]`).allTextContents()).join('').trim()

test('highlights while reading, and the highlight becomes a card', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) =>
        Object.assign(window, { shared: { name: files[0]!.name, size: files[0]!.size } }),
    })
  })
  await page.reload()
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await showText(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('[data-current]')).not.toHaveText(/^(1\.|The|Arrival)\s*$/) // the text follows
  // Holding the text to select it stops the reading.
  await page.getByRole('button', { name: 'Pause' }).waitFor()
  await select(page, 'reached', 'lighthouse')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.screenshot({ path: 'test-results/selection.png' })
  await page.getByRole('button', { name: 'Green' }).click()
  await expect.poll(() => highlighted(page, 'green')).toBe('reached the lighthouse')

  // Tapping it brings the colours back.
  const again = await place(page, 'reached')
  await page.mouse.click(again.x, again.y)
  await page.getByRole('button', { name: 'Purple' }).click()
  await expect.poll(() => highlighted(page, 'purple')).toBe('reached the lighthouse')
  await page.screenshot({ path: 'test-results/highlight.png' })

  await page.reload()
  await page.getByRole('link', { name: 'Highlights' }).click()
  await page.getByRole('button', { name: 'reached the lighthouse' }).click()
  const card = page.getByRole('dialog', { name: 'Highlight card' })
  await expect(card).toContainText('The Lighthouse Clock')
  await card.getByRole('button', { name: 'Share as image' }).click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shared?: { name: string; size: number } }).shared))
    .toMatchObject({ name: 'cadence-quote.png' })
  await page.screenshot({ path: 'test-results/card.png' })
  await card.getByRole('button', { name: 'Open in book' }).click()
  await expect(stage(page)).toHaveText('reached')
  await page.getByRole('link', { name: 'Highlights' }).click()
  await page.getByRole('button', { name: 'reached the lighthouse' }).click()
  await card.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('No highlights yet')).toBeVisible()
})

test('touching the word shows for a moment how much of the book is read', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await goToChapter(page, '3. The Morning')
  await expect(page.getByText(/% of the book/)).toBeHidden()
  await stage(page).click()
  await expect(page.getByText(/^7\d% of the book$/)).toBeVisible()
  await expect(page.getByText(/% of the book/)).toBeHidden({ timeout: 4000 })
})

test('settings apply at once and are remembered', async ({ page }) => {
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await page.getByRole('button', { name: 'Themes & text' }).click()
  await page.getByRole('button', { name: 'Georgia' }).click()
  await page.getByRole('button', { name: 'Paper' }).click()
  await page.getByLabel('Word size').fill('44')
  await page.screenshot({ path: 'test-results/appearance.png' })
  await page.getByRole('button', { name: 'More settings' }).click()
  await page.getByLabel('Speed', { exact: true }).fill('600')
  await page.screenshot({ path: 'test-results/settings.png' })
  await page.keyboard.press('Escape')
  await showText(page)
  await page.reload()
  await expect(stage(page)).toHaveCSS('font-family', /^Georgia/)
  await expect(stage(page)).toHaveCSS('font-size', '44px')
  await expect(stage(page)).toHaveCSS('color', 'rgb(51, 39, 28)')
  await expect(text(page)).toBeVisible()
  await expect(page.getByText('600 wpm')).toBeVisible()
  await page.getByLabel('Words per minute').fill('625')
  await expect(page.getByText('625 wpm')).toBeVisible()
})

test('the language can be changed', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Español' }).click()
  await expect(page.getByRole('heading', { name: 'Inicio', level: 1 })).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'Biblioteca', exact: true }).click()
  await expect(page.getByText('Tu biblioteca está vacía')).toBeVisible()
})

test('a classic can be found, added and read', async ({ page }) => {
  await page.getByRole('link', { name: 'Discover' }).click()
  await page.screenshot({ path: 'test-results/discover.png' })
  await page.getByRole('link', { name: 'Marianela' }).first().click()
  await expect(page.getByText('Benito Pérez Galdós · 1878 · Novel')).toBeVisible()
  await page.getByLabel('Your speed').fill('500')
  await expect(page.getByText('1 h 42 min')).toBeVisible()
  await page.getByRole('button', { name: 'Add to library' }).click()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(stage(page)).toHaveText('I.')
  await back(page)
  await page.getByRole('link', { name: 'Library' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('reading counts for the daily goal', async ({ page }) => {
  await page.evaluate(() => {
    const now = new Date()
    const two = (n: number) => String(n).padStart(2, '0')
    const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
    localStorage.setItem('cadence:days', JSON.stringify({ v: 1, days: { [today]: 299.5 } }))
  })
  await page.reload()
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await stage(page).click()
  await page.waitForTimeout(1200)
  await stage(page).click()
  await back(page)
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('img', { name: '5 of 20 minutes read today' })).toBeVisible()
  await page.screenshot({ path: 'test-results/home.png' })
})

test('a saved backup can be restored', async ({ page }) => {
  // As on a computer; sharing it from a phone is in phone.spec.ts.
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.reload()
  await add(page, 'epub2-ncx.epub')
  await open(page, 'An Accidental Garden')
  await goToChapter(page, 'Leaves')
  await openSettings(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save backup' }).click()
  const file = await (await download).path()
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(stage(page)).toHaveText('Seeds')
  await openSettings(page)
  await page.getByLabel('Restore backup').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(file),
  })
  await expect(page.getByText('Backup restored: 1 book.')).toBeVisible()
  await expect(stage(page)).toHaveText('Leaves')
})

test('the menu of a book marks it as read, and removing needs two taps', async ({ page }) => {
  await add(page, 'plain.txt')
  const more = page.getByRole('button', { name: 'More about plain' })
  await more.click()
  await page.getByRole('button', { name: 'Mark as read' }).click()
  await expect(page.getByText('✓ Read')).toBeVisible()
  await more.click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await page.getByRole('button', { name: 'Tap again to remove' }).click()
  await expect(page.getByText('Your bookcase is empty')).toBeVisible()
})

test('holding a book opens its menu instead of the book', async ({ page }) => {
  await add(page, 'plain.txt')
  const box = (await page.getByRole('link', { name: 'plain' }).boundingBox())!
  await page.mouse.move(box.x + 50, box.y + 50)
  await page.mouse.down()
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeVisible()
  await page.mouse.up()
  await expect(page).toHaveURL(/library$/)
  await page.mouse.click(5, 300)
  await expect(page.getByRole('button', { name: 'Mark as read' })).toBeHidden()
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
  await openSettings(page)
  await page.getByLabel('Speed', { exact: true }).fill('900')
  await page.getByLabel(/^Pause after/).fill('0')
  await page.keyboard.press('Escape')
  await showText(page)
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

test('moves between chapters without the list, and reading goes on', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  const previous = page.getByRole('button', { name: 'Previous chapter' })
  const next = page.getByRole('button', { name: 'Next chapter' })
  await expect(previous).toBeDisabled()
  await next.click()
  await expect(stage(page)).toHaveText('2.')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await next.click()
  await expect(next).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await previous.click()
  await page.getByRole('button', { name: /^Chapter 2 of 3/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: '1. ' }).click()
  await expect(stage(page)).toHaveText('1.')
})

test('the guides point at the focus letter and hold still', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await showText(page)
  const guides = async () => (await page.getByTestId('guides').boundingBox())!
  const middle = () =>
    page.evaluate(() => {
      const center = (e: Element) => e.getBoundingClientRect().x + e.getBoundingClientRect().width / 2
      const mark = document.querySelector('[data-testid=mark]')!
      return Math.abs(center(mark) - center(document.querySelector('[data-testid=focus]')!))
    })
  const before = await guides()
  const word = await stage(page).boundingBox()
  expect(before.width).toBeCloseTo(word!.width, 0)
  expect(before.y).toBeGreaterThanOrEqual(word!.y - 0.5)
  expect(before.y + before.height).toBeLessThanOrEqual(word!.y + word!.height + 0.5)
  for (const chapter of ['2. The Storm', '3. The Morning']) {
    await goToChapter(page, chapter)
    expect(await middle()).toBeLessThan(1)
    expect(await guides()).toEqual(before)
  }
})

test('colours get a meaning, and highlights are filtered by it', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('cadence:book:'))!
    const highlights = [60, 70].map((from) => ({ from, to: from + 2, color: 'blue', at: 1 }))
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), highlights }))
  })
  await page.reload()
  await showText(page)
  await select(page, 'reached', 'lighthouse')
  await page.getByRole('button', { name: 'Green' }).click()
  await back(page)
  await back(page)
  await page.getByRole('link', { name: 'Highlights' }).first().click()
  await page.getByRole('button', { name: 'Colour meanings' }).click()
  await page.getByRole('textbox', { name: 'Green' }).fill('Key idea')
  await page.keyboard.press('Escape')
  const filter = page.getByRole('group', { name: 'Filter by colour' })
  await expect(filter.getByRole('button', { name: /^Key idea/ })).toBeVisible()
  await filter.getByRole('button', { name: /^Key idea/ }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await filter.getByRole('button', { name: 'Blue 2' }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
  await filter.getByRole('button', { name: 'All' }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3)
  await page.reload()
  await expect(filter.getByRole('button', { name: 'Key idea 1' })).toBeVisible()

  // The meaning is there when choosing a colour.
  await page.getByRole('button', { name: 'reached the lighthouse' }).click()
  await page.getByRole('button', { name: 'Open in book' }).click()
  const { x, y } = await place(page, 'reached')
  await page.mouse.click(x, y)
  const bar = page.getByRole('toolbar', { name: 'Highlight' })
  await expect(bar.getByRole('button', { name: 'Key idea' })).toHaveText('Key idea')
  const box = (await bar.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height)
  await bar.getByRole('button', { name: 'Blue' }).click()
  await expect.poll(() => highlighted(page, 'blue')).toContain('reached the lighthouse')
})

test('the week on the home page opens the goals', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 5, 11, 12))
  await page.evaluate(() =>
    localStorage.setItem(
      'cadence:days',
      JSON.stringify({ v: 1, days: { '2026-06-08': 1800, '2026-06-09': 1500, '2026-06-10': 300, '2026-06-02': 1200 } }),
    ),
  )
  await page.reload()
  await add(page, 'plain.txt')
  await page.getByRole('button', { name: 'More about plain' }).click()
  await page.getByRole('button', { name: 'Mark as read' }).click()
  await page.getByRole('link', { name: 'Home' }).click()
  const week = (await page.getByText('This week').boundingBox())!
  await page.mouse.click(week.x + 5, week.y + 60) // anywhere on the card
  await expect(page.getByRole('heading', { name: 'Goals', level: 1 })).toBeVisible()
  const goal = (name: string) => page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })
  await expect(goal('Today')).toContainText('20 min to go')
  await expect(goal('This week')).toContainText('1 hof 2 h 20 minOn track20 min a day to get there')
  await expect(goal('This month')).toContainText('1 h 20 min')
  await expect(goal('This month')).toContainText('Behind')
  await expect(goal('This year')).toContainText('1of 12 books')
  await expect(page.getByRole('listitem', { name: 'Monday: 30 min' })).toBeVisible()
  await expect(page.getByText('daily goal reached on 2 of 4 days')).toBeVisible()
  await page.getByRole('button', { name: 'Earlier' }).click()
  await expect(page.getByRole('listitem', { name: 'Tuesday: 20 min' })).toBeVisible()
  await page.getByRole('button', { name: 'Month', exact: true }).click()
  await expect(page.getByRole('listitem', { name: 'June 9: 25 min' })).toBeVisible()
  await page.getByRole('button', { name: 'Year', exact: true }).click()
  await expect(page.getByRole('listitem', { name: 'June: 80 min' })).toBeVisible()

  await page.getByRole('button', { name: 'Edit goals' }).click()
  await page.getByRole('slider', { name: 'Each week' }).fill('60')
  await page.keyboard.press('Escape')
  await expect(goal('This week')).toContainText('Goal reached')
})

test('the title, author and cover of a PDF can be changed, and undone', async ({ page }) => {
  await add(page, 'outline.pdf')
  await page.locator('a[href^="#/book/"]').first().click()
  const cover = () => page.getByRole('main').locator('img').first().getAttribute('src')
  const original = await cover()
  const sheet = page.getByRole('dialog', { name: 'Edit book' })
  const save = async () => {
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toBeHidden()
  }
  await page.getByRole('button', { name: 'Edit cover' }).click()
  await sheet.getByLabel('Title').fill('Field notes')
  await sheet.getByLabel('Author').fill('Ana Soto')
  await sheet.getByRole('button', { name: 'Cover 7', exact: true }).click()
  await page.screenshot({ path: 'test-results/edit.png' })
  await save()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Field notes' })).toBeVisible()
  expect(decodeURIComponent((await cover())!)).toContain('Ana Soto')

  // Their own image, from the menu of the library.
  await page.getByRole('link', { name: 'Library' }).click()
  await page.getByRole('button', { name: 'More about Field notes' }).click()
  await page.getByRole('button', { name: 'Edit book' }).click()
  await sheet.getByLabel('Use your own image').setInputFiles(fixture('plain.txt'))
  await expect(sheet.getByRole('alert')).toHaveText(/couldn’t be opened/)
  await sheet.getByLabel('Use your own image').setInputFiles(join(import.meta.dirname, '../../public/icon-192.png'))
  await expect(sheet.getByRole('button', { name: 'Your image' })).toHaveAttribute('aria-pressed', 'true')
  await save()
  await expect.poll(cover).toMatch(/^data:image\/jpeg/)
  await page.getByRole('button', { name: 'More about Field notes' }).click()
  await page.getByRole('button', { name: 'Edit book' }).click()
  await sheet.getByRole('button', { name: 'Original cover' }).click()
  await sheet.getByLabel('Title').fill('  ') // an empty title keeps the old one
  await save()
  await expect(page.getByRole('link', { name: /Field notes/ })).toBeVisible()
  if (original!.startsWith('data:image/jpeg')) expect(await cover()).toBe(original)
})

test('the red night light covers everything, and the focus letter still stands out', async ({ page }) => {
  await add(page, 'epub3-rich.epub')
  await open(page, 'The Lighthouse Clock')
  await goToChapter(page, '2. The Storm')
  await page.getByRole('button', { name: 'Themes & text' }).click()
  await page.getByRole('button', { name: 'Paper' }).click()
  await page.getByRole('switch', { name: 'Red night light' }).click()
  await expect(page.getByTestId('night-light')).toHaveCount(2) // the page and the open panel
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.getByTestId('night-light')).toHaveCount(1)
  const pixels = async () => {
    const png = (await stage(page).screenshot()).toString('base64')
    return page.evaluate(async (png) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      const { data } = context.getImageData(0, 0, image.width, image.height)
      let [red, other] = [0, 0]
      for (let n = 0; n < data.length; n += 4) {
        red = Math.max(red, data[n]!)
        other = Math.max(other, data[n + 1]!, data[n + 2]!)
      }
      return { red, other }
    }, png)
  }
  const seen = await pixels()
  expect(seen.red).toBeGreaterThan(220)
  expect(seen.other).toBeLessThan(80) // hardly any green or blue light
  const color = (id: string) => page.getByTestId(id).evaluate((e) => getComputedStyle(e).color)
  expect(await color('focus')).toBe('rgb(255, 255, 255)')
  expect(await stage(page).evaluate((e) => getComputedStyle(e).color)).toBe('rgb(153, 153, 153)')

  // Choosing a theme is a way out of it.
  await page.getByRole('button', { name: 'Themes & text' }).click()
  await page.getByRole('button', { name: 'Paper' }).click()
  await expect(page.getByTestId('night-light')).toHaveCount(0)
})
