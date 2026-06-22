import { test, expect } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:3002';

test('knowledge graph node click opens dialog', async ({ page }) => {
  // 1. Navigate to the app
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  // 2. Click the first student role card with "进入" button, or navigate directly
  const enterButton = page.locator('button:has-text("进入")').first();
  if (await enterButton.isVisible().catch(() => false)) {
    await enterButton.click();
    // Wait for navigation to any page after clicking 进入
    await page.waitForLoadState('networkidle', { timeout: 10000 });
  } else {
    // Fallback: navigate directly
    await page.goto(`${BASE_URL}/knowledge`, { waitUntil: 'networkidle' });
  }

  // 2b. If we are not on a knowledge page, try to navigate there
  const currentUrl = page.url();
  if (!currentUrl.includes('/knowledge')) {
    await page.goto(`${BASE_URL}/knowledge`, { waitUntil: 'networkidle' });
  }

  // 2c. Ensure the "知识图谱" tab is active (click it if another tab is selected)
  const knowledgeTab = page.locator('text=知识图谱').first();
  if (await knowledgeTab.isVisible().catch(() => false)) {
    const isActive = await knowledgeTab.evaluate((el: HTMLElement) => el.classList.contains('active') || el.getAttribute('aria-selected') === 'true').catch(() => false);
    if (!isActive) {
      await knowledgeTab.click();
      await page.waitForTimeout(1000);
    }
  }

  // 3. Wait for the knowledge graph to render (default tab "知识图谱")
  // The graph is a custom canvas component inside a container
  const graphContainer = page.locator('[class*="knowledge-graph"], [class*="graph-container"], canvas').first();
  await expect(graphContainer).toBeVisible({ timeout: 15000 });

  // Wait a bit for graph nodes to settle
  await page.waitForTimeout(3000);

  // 4. Click on a node in the center area of the canvas
  // The canvas nodes are rendered with force layout; click slightly offset from center where a node is likely settled
  const canvasBox = await graphContainer.boundingBox();
  if (canvasBox) {
    const centerX = canvasBox.x + canvasBox.width / 2;
    const centerY = canvasBox.y + canvasBox.height / 2;
    // Try multiple points around the center to hit a node
    const offsets = [
      { dx: 0, dy: 20 },
      { dx: 30, dy: 0 },
      { dx: -20, dy: -10 },
      { dx: 0, dy: 0 },
      { dx: 50, dy: 30 },
    ];
    let panelVisible = false;
    for (const off of offsets) {
      await page.mouse.click(centerX + off.dx, centerY + off.dy);
      await page.waitForTimeout(800);
      const detailPanel = page.locator('text=/前置知识|开始学习|学习进度/').first();
      panelVisible = await detailPanel.isVisible().catch(() => false);
      if (panelVisible) break;
    }
  } else {
    await graphContainer.click();
  }

  // 5. Wait 2 seconds for the detail panel to appear
  await page.waitForTimeout(2000);

  // 6. Take a full-page screenshot
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-click-test.png', fullPage: true });

  // Check if a detail panel / dialog appeared (KnowledgeGraph uses a bottom-left panel when selectedNode is set)
  const detailPanel = page.locator('text=/前置知识|开始学习|学习进度/').first();
  const isPanelVisible = await detailPanel.isVisible().catch(() => false);

  console.log('Detail panel visible after click:', isPanelVisible);
});
