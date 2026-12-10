import { defineConfig } from '@playwright/test'
const views = [
  ['desktop', 1440, 900],
  ['laptop', 1280, 800],
  ['tablet', 768, 1024],
  ['mobile', 390, 844],
  ['small', 360, 800],
] as const
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45000,
  expect: { timeout: 8000 },
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4183',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: (['chromium', 'webkit'] as const).flatMap((browserName) =>
    views.map(([name, width, height]) => ({
      name: browserName + '-' + name,
      testMatch:
        name === 'desktop'
          ? /\.(all|full)\.spec\.ts$/
          : name === 'mobile'
            ? /\.(all|touch)\.spec\.ts$/
            : /\.all\.spec\.ts$/,
      use: {
        browserName,
        viewport: { width, height },
        isMobile: width < 768,
        hasTouch: width <= 768,
        deviceScaleFactor: width < 768 ? 2 : 1,
      },
    })),
  ),
  webServer: {
    command: 'npm run build && npm run preview -- --port 4183 --strictPort',
    url: 'http://127.0.0.1:4183',
    reuseExistingServer: false,
    timeout: 90000,
  },
})
