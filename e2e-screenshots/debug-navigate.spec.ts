import { test, expect } from '@playwright/test';

test('debug navigate to student and find 预演员', async ({ page }) => {
  await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Click the first student card with "进入" (赵思远)
  const firstStudent = page.locator('text=赵思远').locator('..').locator('..').locator('..');
  await firstStudent.click();
  await page.waitForTimeout(3000);

  // Log current URL
  console.log('Current URL:', page.url());

  // Dump visible text
  const text = await page.evaluate(() => document.body.innerText);
  console.log('PAGE TEXT:', text.slice(0, 3000));

  // Find all clickable elements
  const buttons = await page.locator('button, [role="button"], a, div[class], span[class]').all();
  for (const btn of buttons) {
    const txt = await btn.textContent().catch(() => '');
    if (txt && txt.trim()) console.log('ELEM:', txt.trim().slice(0, 100));
  }

  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/debug-navigated.png', fullPage: true });
});
