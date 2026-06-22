import { test, expect } from '@playwright/test';

test('VulnPartner digital human screenshots', async ({ page }) => {
  // Step 1: Navigate to home page
  await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Step 2: Click the first student card (赵思远)
  const firstStudent = page.locator('text=赵思远').locator('..').locator('..').locator('..');
  await firstStudent.click();
  await page.waitForTimeout(3000);

  // Navigate to digital human page via sidebar
  const digitalHumanMenu = page.locator('text=漏洞伴学数字人').first();
  await digitalHumanMenu.click();
  await page.waitForTimeout(3000);

  // Step 3: Wait for page to render fully
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  // Step 4: Take full-page screenshot
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/digital-human-enhanced.png', fullPage: true });

  // Step 5: Click the "预演员" orbital button (top one)
  const yuyanyuanButton = page.locator('text=预演员').first();
  await yuyanyuanButton.click();

  // Step 6: Wait 2 seconds
  await page.waitForTimeout(2000);

  // Step 7: Take another screenshot
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/digital-human-active.png', fullPage: true });
});
