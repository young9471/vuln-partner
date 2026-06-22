import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  try {
    // Step 1: Navigate to the landing page and click a student role card
    await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });

    // Click the first "进入" button to enter as a student
    const enterBtn = page.locator('button:has-text("进入")').first();
    await enterBtn.waitFor({ timeout: 10000 });
    await enterBtn.click();

    // Wait a moment for client-side navigation to settle, then go to /knowledge
    await page.waitForTimeout(2000);
    await page.goto('http://127.0.0.1:3002/knowledge', { waitUntil: 'networkidle' });

    // Step 2: Wait for the knowledge graph to render (default tab "知识图谱")
    await page.waitForSelector('text=知识图谱', { timeout: 10000 });

    // Wait for canvas to be present (knowledge graph canvas)
    await page.waitForSelector('canvas', { timeout: 10000 });

    // Give extra time for graph layout to settle
    await page.waitForTimeout(3000);

    // Step 3: Click on a node in the center area of the canvas
    const canvas = await page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (box) {
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;
      await page.mouse.click(centerX, centerY);
    }

    // Step 4: Wait 2 seconds for the dialog to appear
    await page.waitForTimeout(2000);

    // Step 5: Take a full-page screenshot
    await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-dialog-test.png', fullPage: true });

    // Check if dialog appeared (look for dialog or modal elements)
    const dialogExists = await page.locator('[role="dialog"], .dialog, .modal, [class*="dialog"], [class*="modal"]').count() > 0;
    const overlayExists = await page.locator('[class*="overlay"], [class*="backdrop"]').count() > 0;

    console.log('Dialog element found:', dialogExists);
    console.log('Overlay element found:', overlayExists);

    if (dialogExists || overlayExists) {
      console.log('PASS: A dialog/overlay appeared after clicking the node.');
    } else {
      console.log('FAIL: No dialog or overlay detected after clicking the node.');
    }
  } catch (error) {
    console.error('Test error:', error.message);
    await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-dialog-test-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
})();
