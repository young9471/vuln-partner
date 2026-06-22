import { test, expect } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:3002';
const SCREENSHOT_DIR = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots';

test('knowledge graph dialog shows content correctly', async ({ page }) => {
  // Collect console errors
  const consoleErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  // 1. Navigate to the knowledge graph page
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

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

  // 3. Click on a node in the center area of the canvas
  const canvas = page.locator('canvas, svg, .graph-canvas, .knowledge-graph canvas').first();
  await expect(canvas).toBeVisible();
  const canvasBox = await canvas.boundingBox();
  if (canvasBox) {
    // Click near the center of the canvas (where a node is likely located)
    await page.mouse.click(
      canvasBox.x + canvasBox.width / 2,
      canvasBox.y + canvasBox.height / 2
    );
  }

  // 4. Wait 3 seconds for the dialog to fully render
  await page.waitForTimeout(3000);

  // 5. Take a full-page screenshot
  await page.screenshot({ path: `${SCREENSHOT_DIR}/knowledge-graph-dialog-content.png`, fullPage: true });

  // 6. Verify dialog shows atom title, content, and action buttons
  const dialog = page.locator('dialog, [role="dialog"], .dialog, .modal, [class*="dialog"], [class*="modal"]').first();
  const dialogVisible = await dialog.isVisible().catch(() => false);
  console.log('Dialog visible:', dialogVisible);

  if (dialogVisible) {
    // Check for title
    const title = dialog.locator('h1, h2, h3, .title, [class*="title"]').first();
    const titleText = await title.textContent().catch(() => null);
    console.log('Dialog title:', titleText);
    expect(titleText).not.toBeNull();
    expect(titleText?.trim().length).toBeGreaterThan(0);

    // Check for content
    const content = dialog.locator('p, .content, [class*="content"], .description, [class*="description"]').first();
    const contentText = await content.textContent().catch(() => null);
    console.log('Dialog content:', contentText);
    expect(contentText).not.toBeNull();
    expect(contentText?.trim().length).toBeGreaterThan(0);

    // Check for action buttons
    const buttons = dialog.locator('button, [role="button"], a[class*="button"]').first();
    const buttonsVisible = await buttons.isVisible().catch(() => false);
    console.log('Action buttons visible:', buttonsVisible);
    expect(buttonsVisible).toBe(true);
  } else {
    // Fallback: check if any overlay/popup appeared
    const overlay = page.locator('.overlay, .popup, [class*="overlay"], [class*="popup"]').first();
    const overlayVisible = await overlay.isVisible().catch(() => false);
    console.log('Overlay/popup visible:', overlayVisible);
    expect(overlayVisible).toBe(true);
  }

  // Report console errors
  if (consoleErrors.length > 0) {
    console.log('Console errors detected:', consoleErrors);
  }
});
