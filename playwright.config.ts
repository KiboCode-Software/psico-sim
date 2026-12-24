import { defineConfig, devices } from '@playwright/test';

// En esta máquina la caché global de navegadores (%LOCALAPPDATA%\ms-playwright)
// se limpia de forma intermitente. Guardamos los navegadores dentro del
// proyecto para que persistan. Debe coincidir con el valor usado al instalar:
//   PLAYWRIGHT_BROWSERS_PATH=./.pw-browsers npx playwright install chromium firefox
if (!process.env.PLAYWRIGHT_BROWSERS_PATH) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = './.pw-browsers';
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
