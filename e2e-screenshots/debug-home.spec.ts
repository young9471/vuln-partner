import { test, expect } from '@playwright/test';

test('debug home page and navigate', async ({ page }) => {
  await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  // Dump all visible text
  const text = await page.evaluate(() => document.body.innerText);
  console.log('HOME PAGE TEXT:', text.slice(0, 3000));

  // Dump all button/link texts
  const buttons = await page.locator('button, [role="button"], a').all();
  for (const btn of buttons) {
    const txt = await btn.textContent().catch(() => '');
    if (txt && txt.trim()) console.log('HOME BTN:', txt.trim().slice(0, 100));
  }

  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/debug-home.png', fullPage: true });
});
