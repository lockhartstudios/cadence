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

test('shares the address of the app, not of the open book', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async (data: unknown) => Object.assign(window, { shared: data }) })
  })
  await page.goto('./#/library')
  await page.getByRole('button', { name: 'Share Cadence' }).click()
  expect(await page.evaluate(() => (window as unknown as { shared: unknown }).shared)).toMatchObject({ url: baseURL })
})

test('on a phone the backup goes to the share menu', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => Object.assign(window, { shared: files[0]!.name }),
    })
  })
  await openBook(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Save backup' }).click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { shared: string }).shared))
    .toMatch(/^cadence-backup-.*\.json$/)
})

test('the book text opens above the navigation bar', async ({ page }) => {
  await openBook(page)
  await page.getByRole('button', { name: 'Choose starting word' }).click()
  const place = async (name: 'region' | 'navigation') => (await page.getByRole(name).last().boundingBox())!
  await expect
    .poll(async () => {
      const [text, nav] = [await place('region'), await place('navigation')]
      return text.y + text.height <= nav.y
    })
    .toBe(true)
})

test('everything that can be tapped is at least 44 px high', async ({ page }) => {
  const small = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, nav a, select, label:has(input[type=file])')]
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
  await page.getByRole('button', { name: 'Settings' }).click()
  expect(await small()).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Settings' })).toBeHidden()
  await page.getByRole('link', { name: 'Library' }).click()
  expect(await small()).toEqual([])
})
