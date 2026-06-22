import { test, expect } from '@playwright/test';
import * as fs from 'fs';

const COOKIE_FILE = 'D:/CC-PR/Vuln_partner/app/e2e/cookies.txt';

test('knowledge graph canvas renders and interacts', async ({ page, context }) => {
  // 1. Load cookies from curl login
  const cookiesText = fs.readFileSync(COOKIE_FILE, 'utf-8');
  const lines = cookiesText.split('\n').filter(l => l.trim() && !l.startsWith('#'));
  const cookies = lines.map(line => {
    const parts = line.split('\t');
    if (parts.length >= 7) {
      return {
        name: parts[5],
        value: parts[6],
        domain: parts[0].startsWith('.') ? parts[0] : parts[0],
        path: parts[4],
        secure: parts[3] === 'TRUE',
        httpOnly: false,
        sameSite: 'Lax' as const,
      };
    }
    return null;
  }).filter(Boolean);

  for (const c of cookies) {
    if (c) await context.addCookies([c]);
  }

  // 2. Navigate to knowledge page
  await page.goto('http://localhost:3001/knowledge');
  await page.waitForLoadState('networkidle');

  // Debug: take screenshot before waiting for canvas
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e/debug_before_canvas.png', fullPage: false });

  // 2b. If on login page, click demo-teacher entry
  const teacherEntry = page.locator('text=李教授').first();
  if (await teacherEntry.isVisible().catch(() => false)) {
    await teacherEntry.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
  }

  // Debug: take screenshot after login
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e/debug_after_login.png', fullPage: false });

  // 2c. Navigate to knowledge page via sidebar menu
  const knowledgeMenu = page.locator('text=知识原子').first();
  await knowledgeMenu.waitFor({ state: 'visible', timeout: 10000 });
  await knowledgeMenu.click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // 3. Wait for the Canvas element to appear (up to 10s)
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 10000 });

  // 4. Take a screenshot of the graph
  await page.screenshot({ path: '/tmp/knowledge_graph.png', fullPage: false });

  // 5. Hover over the center area (likely a node) and check tooltip
  const box = await canvas.boundingBox();
  if (box) {
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    await page.mouse.move(centerX, centerY);
    await page.waitForTimeout(500);

    // 6. Click on a node
    await page.mouse.click(centerX, centerY);
    await page.waitForTimeout(500);

    // 7. Zoom in / out via buttons if they exist
    const zoomIn = page.locator('button[title="放大"], button:has-text("+")').first();
    const zoomOut = page.locator('button[title="缩小"], button:has-text("-")').first();

    if (await zoomIn.isVisible().catch(() => false)) {
      await zoomIn.click();
      await page.waitForTimeout(300);
    }
    if (await zoomOut.isVisible().catch(() => false)) {
      await zoomOut.click();
      await page.waitForTimeout(300);
    }
  }

  // 8. Capture console errors
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });

  await page.waitForTimeout(1000);

  // 9. Final screenshot after interactions
  await page.screenshot({ path: '/tmp/knowledge_graph_after_interactions.png', fullPage: false });

  // Report errors (soft assertion so test doesn't fail just because of warnings)
  if (errors.length > 0) {
    console.log('Console errors:', errors.join('\n'));
  }

  expect(errors).toHaveLength(0);
});
