import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'D:/CC-PR/Vuln_partner/app/e2e',
  fullyParallel: false,
  workers: 1,
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
