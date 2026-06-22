import { test, expect } from '@playwright/test';

test('debug digital human page', async ({ page }) => {
  await page.goto('http://127.0.0.1:3002/digital-students', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  // Dump all visible text
  const text = await page.evaluate(() => document.body.innerText);
  console.log('PAGE TEXT:', text.slice(0, 2000));

  // Dump all button texts
  const buttons = await page.locator('button, [role="button"], a').all();
  for (const btn of buttons) {
    const txt = await btn.textContent().catch(() => '');
    if (txt && txt.trim()) console.log('BTN:', txt.trim().slice(0, 100));
  }

  // Try to find "预演员"
  const yuyanyuan = await page.locator(':has-text("预演员")').count();
  console.log('Found 预演员 count:', yuyanyuan);

  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/debug-digital-human.png', fullPage: true });
});
