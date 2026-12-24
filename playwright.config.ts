import { defineConfig, devices } from '@playwright/test';

// E2E contra el build (`vite preview`), en modo local (sin código): no habla con el Worker real.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // Sin service worker: si no, `page.route` no ve los pedidos que atiende. e2e/pwa.spec.ts lo vuelve a permitir.
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 5'] } },
    { name: 'compu', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
});
