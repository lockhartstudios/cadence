import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

/** The reader on a computer: a large word and an open book under it. */
test.use({ viewport: { width: 1440, height: 900 }, isMobile: false })

const errors: string[] = []
const text = (page: Page) => page.getByRole('region', { name: 'Book text' })
const stage = (page: Page) => page.getByRole('button', { name: 'Word area' })

test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await page.getByRole('button', { name: 'Add books or text' }).click()
  await page.getByLabel('Add books', { exact: true }).setInputFiles(join(import.meta.dirname, '../fixtures/long.epub'))
  await expect(page.getByRole('status').first()).toContainText('Added')
})
test.afterEach(() => expect(errors).toEqual([]))

async function read(page: Page) {
  await page.locator('a[href^="#/book/"]').first().click()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await page.getByRole('button', { name: 'Show text' }).click()
  await expect(text(page)).toBeVisible()
}

/** First and last words that can be seen, and whether the current one is among them. */
const pages = (page: Page) =>
  text(page).evaluate((box) => {
    const { left, right, top, bottom } = box.getBoundingClientRect()
    const middle = (left + right) / 2
    const seen = { left: 0, right: 0, cut: 0, current: false }
    for (const element of box.querySelectorAll('[data-block]')) {
      const range = document.createRange()
      range.selectNodeContents(element)
      for (const rect of range.getClientRects()) {
        if (rect.left >= right || !rect.width) continue
        if (rect.top < top || rect.bottom > bottom || rect.right > right) seen.cut++
        else if (rect.left < middle) seen.left++
        else seen.right++
      }
    }
    const word = box.querySelector('[data-current]')?.getBoundingClientRect()
    seen.current = !!word && word.left >= left && word.right <= right && word.top >= top && word.bottom <= bottom
    return seen
  })

test('uses the whole width, without sliders to move through the book', async ({ page }) => {
  const shown = await page.getByRole('main').boundingBox()
  expect(shown!.x + shown!.width).toBe(1440)
  await page.locator('a[href^="#/book/"]').first().click()
  // Reading is green; adding a book keeps the accent colour.
  await expect(page.getByRole('link', { name: 'Start reading' })).toHaveCSS('background-color', 'rgb(126, 226, 160)')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await page.getByRole('button', { name: 'Show text' }).click()
  await expect(page.getByRole('slider')).toHaveCount(1) // only the speed

  const word = await stage(page).boundingBox()
  expect(word!.height).toBeGreaterThanOrEqual(900 * 0.4)
  expect((await text(page).boundingBox())!.width).toBeGreaterThan(1440 * 0.9)
  expect(parseFloat(await stage(page).evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThan(100)
})

test('two pages, and the leaf turns when both have been read', async ({ page }) => {
  await read(page)
  const first = await pages(page)
  expect(first.left).toBeGreaterThan(3)
  expect(first.right).toBeGreaterThan(3)
  expect(first).toMatchObject({ cut: 0, current: true })
  const opening = await text(page).locator('[data-block]').first().textContent()

  // Reading from the last words of the second page.
  const box = (await text(page).boundingBox())!
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height - 45)
    await expect(stage(page)).not.toHaveText('1.', { timeout: 300 })
  }).toPass()
  await expect(page.getByTestId('turning')).toHaveCount(0)
  await page.getByRole('slider').fill('900')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByTestId('turning')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible() // it goes on reading
  await expect(page.getByTestId('turning')).toHaveCount(0)
  await stage(page).click()
  await expect.poll(() => pages(page)).toMatchObject({ cut: 0, current: true })
  expect(await text(page).locator('[data-block]').first().textContent()).not.toBe(opening)

  // Back to exactly the same pages.
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('turning')).toBeVisible()
  await expect(text(page).locator('[data-block]').first()).toHaveText(opening!)
  await expect(page.getByTestId('turning')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Previous pages' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Next pages' }).click()
  await expect(text(page).locator('[data-block]').first()).not.toHaveText(opening!)
})

test('while it turns, both faces look like the real pages', async ({ page }) => {
  await read(page)
  /** The first paragraphs, which fit in the left page, wherever they are drawn. */
  const shape = (selector: string) =>
    page.locator(selector).evaluateAll((all) =>
      all.slice(0, 2).map((e) => [(e as HTMLElement).offsetWidth, e.textContent, (e as HTMLElement).offsetTop]),
    )
  const before = await shape('[data-block]')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('turning')).toBeVisible()
  const at = (part: number) =>
    page.evaluate((part) => {
      for (const animation of document.getAnimations()) {
        animation.pause()
        animation.currentTime = 750 * part
      }
    }, part)
  await at(0.25)
  expect(await shape('[data-testid=turning] > :first-child > :first-child > *')).toEqual(before)
  const front = page.locator('.turn-front')
  const behind = page.locator('.turn-behind')
  await expect(front).toHaveCSS('visibility', 'visible')
  await expect(behind).toHaveCSS('visibility', 'hidden')
  await at(0.75)
  await expect(front).toHaveCSS('visibility', 'hidden')
  await expect(behind).toHaveCSS('visibility', 'visible')
  expect(await shape('.turn-behind > :first-child > *')).toEqual(await shape('[data-block]'))
})

test('the pages adapt to the window and to people who avoid motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await read(page)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('turning')).toHaveCount(0)
  for (const size of [{ width: 1000, height: 620 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size)
    await expect.poll(() => pages(page)).toMatchObject({ cut: 0, current: true })
  }
  await page.getByRole('button', { name: 'Full page' }).click()
  await expect.poll(() => pages(page)).toMatchObject({ cut: 0, current: true })
  await page.setViewportSize({ width: 390, height: 760 }) // back to one column that scrolls
  await expect(page.getByRole('button', { name: 'Next pages' })).toHaveCount(0)
  await expect(text(page)).toBeVisible()
})
