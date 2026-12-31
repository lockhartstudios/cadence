import { join } from 'node:path'
import { preview, type PreviewServer } from 'vite'
import { expect, test } from '@playwright/test'

const fixture = (name: string) => join(import.meta.dirname, '../fixtures', name)

test('is installable: the manifest and its icons are right', async ({ page, request, baseURL }) => {
  await page.goto('./')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifest = await (await request.get(new URL(href!, baseURL).href)).json()
  expect(manifest).toMatchObject({ name: 'Cadence', display: 'standalone', start_url: '/cadence/', scope: '/cadence/' })
  const touchIcon = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
  for (const src of [touchIcon!, ...manifest.icons.map((icon: { src: string }) => icon.src)]) {
    const icon = await request.get(new URL(src, baseURL).href)
    expect(icon.headers()['content-type'], src).toBe('image/png')
  }
})

// Its own server, to really switch it off: the engines differ in how they fake being offline.
let server: PreviewServer
test.beforeEach(async () => {
  server = await preview({ preview: { port: 4180 + test.info().parallelIndex, strictPort: true } })
})
const switchOff = () =>
  new Promise<void>((done) => {
    server.httpServer.close(() => done())
    if ('closeAllConnections' in server.httpServer) server.httpServer.closeAllConnections()
  })
test.afterEach(switchOff)

test('without a connection it opens, adds any kind of book and reads', async ({ page }) => {
  await page.goto(server.resolvedUrls!.local[0]!)
  await page.evaluate(async () => void (await navigator.serviceWorker.ready))
  await page.reload() // from now on the saved copy answers
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // A classic added with a connection is read later without one.
  await page.goto(`${server.resolvedUrls!.local[0]!}#/book/time`)
  await page.getByRole('button', { name: 'Add to library' }).click()
  await expect(page.getByRole('link', { name: 'Start reading' })).toBeVisible()
  await switchOff()

  await page.reload()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('button', { name: 'Word area' })).toHaveText('I.')
  await page.goto(`${page.url().split('#')[0]}#/book/drac`)
  await page.getByRole('button', { name: 'Add to library' }).click()
  await expect(page.getByRole('alert')).toContainText('Check your connection')
  await page.getByRole('link', { name: 'Library' }).click()
  await page.getByRole('button', { name: 'Add books or text' }).click()
  await page
    .getByLabel('Add books', { exact: true })
    .setInputFiles(['epub3-rich.epub', 'outline.pdf'].map(fixture))
  await expect(page.getByRole('status').first()).toHaveText('Added 2 books.')
  await page.getByRole('link', { name: 'outline' }).click()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('button', { name: 'Word area' })).toHaveText('Tides')
  const fonts = ['Literata Variable', 'EB Garamond', 'Merriweather', 'Atkinson Hyperlegible']
  for (const font of fonts) {
    const loaded = await page.evaluate((f) => document.fonts.load(`16px '${f}'`, 'Tides').then((l) => l.length), font)
    expect(loaded, font).toBeGreaterThan(0)
  }
})
