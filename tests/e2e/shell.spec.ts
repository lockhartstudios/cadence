import { expect, test } from '@playwright/test'

for (const [colorScheme, background] of [
  ['light', 'rgb(217, 208, 208)'],
  ['dark', 'rgb(35, 31, 34)'],
] as const) {
  test(`loads on a phone in ${colorScheme} mode`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`)
    })
    await page.emulateMedia({ colorScheme })
    await page.goto('./')

    await expect(page.getByRole('heading', { name: 'Cadence', level: 1 })).toBeVisible()
    await expect(page.locator('body')).toHaveCSS('background-color', background)
    await expect(page.getByText('Load sample book')).toHaveCount(0)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
    expect(errors).toEqual([])
    await page.screenshot({ path: `test-results/shell-${colorScheme}.png` })
  })
}
