import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const fixture = (name: string) => join(import.meta.dirname, '../fixtures', name)
const guide = (page: Page) => page.getByRole('region', { name: 'Use Cadence as an app' })
const stage = (page: Page) => page.getByRole('button', { name: 'Word area' })

async function openBook(page: Page) {
  await page.goto('./')
  await page.getByRole('button', { name: 'Add books or text' }).click()
  await page.getByLabel('Add books', { exact: true }).setInputFiles(fixture('epub3-rich.epub'))
  await page.getByRole('link', { name: 'The Lighthouse Clock' }).click()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(stage(page)).toBeVisible()
}

test('explains how to install, only on iPhone and only until dismissed', async ({ page, isMobile }) => {
  await page.goto('./')
  await expect(page.getByText('Your bookcase is empty')).toBeVisible()
  if (test.info().project.name !== 'iphone-safari') return expect(guide(page)).toBeHidden()
  expect(isMobile).toBe(true)
  await expect(guide(page)).toContainText('Add to Home Screen')
  await expect(guide(page)).toContainText('before adding books')
  await guide(page).getByRole('button', { name: 'Not now' }).click()
  await page.reload()
  await expect(page.getByText('Your bookcase is empty')).toBeVisible()
  await expect(guide(page)).toBeHidden()
})

test('opened from the home screen, there is nothing to install', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./')
  await expect(page.getByText('Your bookcase is empty')).toBeVisible()
  await expect(guide(page)).toBeHidden()
})

test('the screen stays on only while reading', async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = []
    Object.assign(window, { screenLog: log })
    const request = async () => {
      log.push('on')
      return { release: async () => void log.push('off') }
    }
    Object.defineProperty(navigator, 'wakeLock', { value: { request } })
  })
  const log = () => page.evaluate(() => (window as unknown as { screenLog: string[] }).screenLog)
  await openBook(page)
  expect(await log()).toEqual([])
  await stage(page).click()
  await expect.poll(log).toEqual(['on'])
  await stage(page).click()
  await expect.poll(log).toEqual(['on', 'off'])
})

test('on a phone the backup goes to the share menu', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => Object.assign(window, { shared: files[0]!.name }),
    })
  })
  await openBook(page)
  await page.getByRole('button', { name: 'Themes & text' }).click()
  await page.getByRole('button', { name: 'More settings' }).click()
  await page.getByRole('button', { name: 'Save backup' }).click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shared: string }).shared))
    .toMatch(/^cadence-backup-.*\.json$/)
})

test('word, text and controls all fit, also on a small phone and on its side', async ({ page }) => {
  await openBook(page)
  await page.getByRole('button', { name: 'Show text' }).click()
  for (const [width, height] of [[390, 760], [375, 550], [320, 500], [740, 340]] as const) {
    await page.setViewportSize({ width, height })
    const place = async (role: 'button' | 'region', name: string) =>
      (await page.getByRole(role, { name, exact: true }).boundingBox())!
    const [word, text, play] = [
      await place('button', 'Word area'), await place('region', 'Book text'), await place('button', 'Play'),
    ]
    const size = `${width}×${height}`
    expect(word.y + word.height, size).toBeLessThanOrEqual(text.y + 1)
    expect(text.height, size).toBeGreaterThan(70)
    expect(text.y + text.height, size).toBeLessThanOrEqual(play.y)
    expect(play.y + play.height, size).toBeLessThanOrEqual(height)
  }
})

test('everything that can be tapped is at least 44 px high', async ({ page }) => {
  const small = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, nav a, select, [role=group] a, label:has(input[type=file])')]
        .filter((e) => e.checkVisibility())
        .map((e) => {
          const extra = parseFloat(getComputedStyle(e, '::after').top) || 0
          return { name: e.ariaLabel ?? e.textContent, height: Math.round(e.offsetHeight - 2 * Math.min(0, extra)) }
        })
        .filter(({ height }) => height < 44),
    )
  await page.goto('./')
  await page.getByRole('button', { name: 'Add books or text' }).click()
  expect(await small()).toEqual([])
  await page.keyboard.press('Escape')
  await openBook(page)
  expect(await small()).toEqual([])
  await page.getByRole('button', { name: 'Themes & text' }).click()
  expect(await small()).toEqual([])
  await page.getByRole('button', { name: 'More settings' }).click()
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  expect(await small()).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('link', { name: 'Start reading' })).toBeVisible()
  expect(await small()).toEqual([])
  await page.getByRole('link', { name: 'Library' }).click()
  await page.getByRole('button', { name: 'More about The Lighthouse Clock' }).click()
  expect(await small()).toEqual([])
})

test('the bar at the bottom stays in place with one book or many', async ({ page }) => {
  await openBook(page)
  await page.getByRole('button', { name: 'Back' }).click()
  const bar = page.getByRole('navigation')
  const places: unknown[] = []
  for (const name of ['Discover', 'Library', 'Home']) {
    await bar.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
    places.push(await bar.boundingBox())
    // A page shorter than the screen is what moved the bar on a real iPhone.
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThanOrEqual(0)
  }
  expect(places[1]).toEqual(places[0])
  expect(places[2]).toEqual(places[0])
})
