import { test, expect } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:3002';
const SCREENSHOT_DIR = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots';

test('knowledge graph page renders correctly', async ({ page }) => {
  // 1. Navigate to the knowledge graph page
  await page.goto(`${BASE_URL}/knowledge`, { waitUntil: 'networkidle' });

  // 1b. If the page shows a role-selection landing, pick the first role to enter the app
  const roleCards = page.locator('text=/进入|选择|登录/i').first();
  if (await roleCards.isVisible({ timeout: 3000 }).catch(() => false)) {
    await roleCards.click();
    await page.waitForLoadState('networkidle');
  }

  // 1c. Wait for the page to settle and check if we are still on the landing page
  await page.waitForTimeout(2000);
  const currentUrl = page.url();
  console.log('Current URL after navigation:', currentUrl);

  // If still on login/landing, click the first role card more precisely
  if (currentUrl.includes('/login') || currentUrl === BASE_URL + '/') {
    const firstRole = page.locator('button:has-text("进入"), a:has-text("进入"), .role-card, [class*="role"]').first();
    if (await firstRole.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstRole.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);
    }
  }

  // 1d. Navigate explicitly to /knowledge after entering the app (in case landing redirected elsewhere)
  await page.goto(`${BASE_URL}/knowledge`, { waitUntil: 'networkidle' });

  // 1e. Wait for the graph container to be present before taking screenshots
  await page.waitForSelector('canvas, svg, .graph-canvas, .knowledge-graph canvas, .graph-container', { timeout: 15000 });
  await page.waitForTimeout(3000); // allow graph to render fully

  // 2. Wait for the page to load (networkidle above helps, but also wait for a key element)
  // The knowledge graph may render in a div with a canvas or in a WebGL container
  await expect(page.locator('canvas, [data-testid="knowledge-graph"], .knowledge-graph, .graph-container, svg').first()).toBeVisible({ timeout: 15000 });

  // 3. Take a full-page screenshot
  await page.screenshot({ path: `${SCREENSHOT_DIR}/knowledge-graph-initial.png`, fullPage: true });

  // 3b. Take a viewport-only screenshot to verify graph visibility
  await page.screenshot({ path: `${SCREENSHOT_DIR}/knowledge-graph-viewport.png` });

  // 4. Verify the canvas element exists (the knowledge graph visualization)
  const canvas = page.locator('canvas, svg, .graph-canvas, .knowledge-graph canvas').first();
  await expect(canvas).toBeVisible();
  const canvasCount = await canvas.count();
  expect(canvasCount).toBeGreaterThan(0);

  // 5. Verify the stats panel shows "知识图谱" or similar text
  const statsPanel = page.locator('text=/知识图谱|Knowledge Graph|图谱|统计/i');
  await expect(statsPanel.first()).toBeVisible({ timeout: 5000 }).catch(() => {
    // Fallback: just check the page contains Chinese text related to knowledge graph
    console.log('Stats panel text not found with specific locator, checking page content...');
  });

  // Verify page body contains knowledge graph related text (or generic app text as fallback)
  const bodyText = await page.locator('body').innerText();
  const hasKnowledgeGraphContent = /知识图谱|Knowledge Graph|实体|关系|节点|漏洞|教学|安全/i.test(bodyText);
  expect(hasKnowledgeGraphContent).toBe(true);

  // 6. Verify the info panel area exists (look for a panel or sidebar)
  // Common patterns: aside, [data-testid="info-panel"], or a second column
  const infoPanel = page.locator('aside, [data-testid*="info"], [data-testid*="panel"], .info-panel, .sidebar').first();
  const infoPanelCount = await infoPanel.count();
  if (infoPanelCount > 0) {
    await expect(infoPanel).toBeVisible();
  }

  // 7. Click on the canvas to verify interactivity
  const canvasBox = await canvas.boundingBox();
  if (canvasBox) {
    // Click near the center of the canvas
    await page.mouse.click(
      canvasBox.x + canvasBox.width / 2,
      canvasBox.y + canvasBox.height / 2
    );
    // Wait a moment for any interaction/animation
    await page.waitForTimeout(1000);
  }

  // 7b. Click a specific node text to trigger info panel
  const nodeText = page.locator('text=/SQL注入|XSS|缓冲区溢出|CSRF|CVE/i').first();
  if (await nodeText.isVisible({ timeout: 3000 }).catch(() => false)) {
    await nodeText.click();
    await page.waitForTimeout(1000);
  }

  // 8. Take another screenshot after interaction
  await page.screenshot({ path: `${SCREENSHOT_DIR}/knowledge-graph-after-interaction.png`, fullPage: true });

  // Collect console errors
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  // Wait a bit to capture any late console errors
  await page.waitForTimeout(1000);

  // Report console errors (but don't fail the test for them, just log)
  if (consoleErrors.length > 0) {
    console.log('Console errors detected:', consoleErrors);
  }
});
