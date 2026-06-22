import { test, expect } from '@playwright/test';

test('debug digital human page', async ({ page }) => {
  await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Click the first student card (赵思远)
  const firstStudent = page.locator('text=赵思远').locator('..').locator('..').locator('..');
  await firstStudent.click();
  await page.waitForTimeout(3000);

  // Click "漏洞伴学数字人" in the sidebar
  const digitalHumanMenu = page.locator('text=漏洞伴学数字人').first();
  await digitalHumanMenu.click();
  await page.waitForTimeout(3000);

  console.log('Current URL:', page.url());

  // Dump visible text
  const text = await page.evaluate(() => document.body.innerText);
  console.log('DIGITAL HUMAN TEXT:', text.slice(0, 4000));

  // Find all clickable elements
  const buttons = await page.locator('button, [role="button"], a, div[class], span[class]').all();
  for (const btn of buttons) {
    const txt = await btn.textContent().catch(() => '');
    if (txt && txt.trim()) console.log('ELEM:', txt.trim().slice(0, 100));
  }

  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/debug-digital-human-page.png', fullPage: true });
});
