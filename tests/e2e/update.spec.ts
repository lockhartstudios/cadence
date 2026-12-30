import { appendFile, cp } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { preview } from 'vite'

test('a new version waits for permission and then replaces the old one', async ({ page }) => {
  // A copy of the compiled app, to publish a "new version" of it halfway through.
  const outDir = test.info().outputPath('site')
  await cp(join(import.meta.dirname, '../../dist'), outDir, { recursive: true })
  const server = await preview({
    build: { outDir },
    preview: { port: 4200 + test.info().parallelIndex, strictPort: true },
  })
  // (Browsers refuse some ports, such as 4190.)
  const waiting = () =>
    page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)
  try {
    await page.goto(server.resolvedUrls!.local[0]!)
    await page.evaluate(async () => void (await navigator.serviceWorker.ready))
    await page.reload()
    const notice = page.getByText('A new version of Cadence is ready.')
    await expect(page.getByText('Your bookcase is empty')).toBeVisible()
    await expect(notice).toBeHidden()

    await appendFile(join(outDir, 'sw.js'), '\n// new version')
    // The reader comes back to the app after a while.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(notice).toBeVisible()
    expect(await waiting()).toBe(true)

    const reloaded = page.waitForEvent('load')
    await page.getByRole('button', { name: 'Update now' }).click()
    await reloaded
    await expect(page.getByText('Your bookcase is empty')).toBeVisible()
    await expect(notice).toBeHidden()
    expect(await waiting()).toBe(false)
  } finally {
    await new Promise<void>((done) => {
      server.httpServer.close(() => done())
      if ('closeAllConnections' in server.httpServer) server.httpServer.closeAllConnections()
    })
  }
})
