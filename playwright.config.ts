import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4173/cadence/'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  projects: [
    // The main target: WebKit is the engine of Safari. Needs `npx playwright install webkit`.
    { name: 'iphone-safari', use: { ...devices['iPhone 15'] } },
    // Uses the installed Google Chrome, so no browser download is needed.
    { name: 'android-chrome', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: [
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url,
      reuseExistingServer: false,
    },
    {
      // A compiled page that only exposes the parsers, to test them in a real browser.
      command:
        'vite build -c tests/e2e/harness/vite.config.ts && vite preview -c tests/e2e/harness/vite.config.ts',
      url: 'http://localhost:4174',
      reuseExistingServer: false,
    },
  ],
})
