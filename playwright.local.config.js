import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e-local', workers: 1,
  use: { baseURL: 'http://127.0.0.1:5174', browserName: 'chromium' },
  webServer: { command: 'npm run dev:local', url: 'http://127.0.0.1:5174', env: { PORT: '5174' }, reuseExistingServer: false }
});
