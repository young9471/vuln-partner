import { test, expect } from '@playwright/test';
import path from 'path';

test('screenshot knowledge graph page', async ({ page }) => {
  // 1. Navigate to the dev server
  await page.goto('http://127.0.0.1:3002');
  await page.waitForLoadState('networkidle');

  // 2. Click the first student role card with "进入" button
  // Try to find a clickable link or button containing "进入"
  const link = page.locator('a:has-text("进入"), button:has-text("进入"), [role="button"]:has-text("进入"), .card:has-text("进入"), [class*="card"]:has-text("进入")').first();
  const count = await link.count();
  console.log('Found', count, 'elements with 进入');
  if (count > 0) {
    const tag = await link.evaluate(el => el.tagName);
    console.log('Tag of first 进入 element:', tag);
    await link.click();
  } else {
    // Fallback: click the text itself
    await page.locator('text=进入').first().click();
  }

  // Wait for navigation or URL change (SPA might not navigate)
  try {
    await page.waitForURL(/.*\/knowledge.*/, { timeout: 10000 });
  } catch {
    console.log('No navigation to /knowledge detected, current URL:', page.url());
  }

  // If still on home, maybe the app is SPA and we need to navigate directly
  if (!page.url().includes('/knowledge')) {
    console.log('Navigating directly to /knowledge');
    await page.goto('http://127.0.0.1:3002/knowledge');
    await page.waitForLoadState('networkidle');
  }

  // Wait for a graph canvas or svg to appear
  const graphLocator = page.locator('canvas, svg, .graph, [class*="graph"], [class*="Graph"], #graph, [data-testid="graph"]').first();
  await expect(graphLocator).toBeVisible({ timeout: 15000 });

  // Extra safety wait for any animations
  await page.waitForTimeout(2000);

  // 4. Full-page screenshot
  const screenshotPath = path.resolve('D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-improved.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log('Screenshot saved to', screenshotPath);
});
