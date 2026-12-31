import { expect, test } from '@playwright/test'

for (const [name, colorScheme, width] of [
  ['a phone in light mode', 'light', 0],
  ['a phone in dark mode', 'dark', 0],
  ['a computer', 'dark', 1280],
] as const) {
  test(`loads on ${name}, always dark`, async ({ page }) => {
    if (width) await page.setViewportSize({ width, height: 800 })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`)
    })
    await page.emulateMedia({ colorScheme })
    await page.goto('./')

    await expect(page.getByRole('heading', { name: 'Home', level: 1 })).toBeVisible()
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await expect(page.getByText('Load sample book')).toHaveCount(0)
    for (const path of ['#/', '#/discover', '#/library', '#/search', '#/highlights', '#/book/drac']) {
      await page.goto(`./${path}`)
      await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, path).toBe(0)
    }
    expect(errors).toEqual([])
    await page.screenshot({ path: `test-results/shell-${colorScheme}-${width}.png` })
  })
}
