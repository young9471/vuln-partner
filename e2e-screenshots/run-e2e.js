import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  try {
    // 1. Navigate to the dev server
    await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle' });
    console.log('Loaded homepage');

    // 2. Click the first student role card with "进入" button
    const enterButton = page.locator('button:has-text("进入"), [data-testid="enter-btn"], .enter-btn, .btn:has-text("进入")').first();
    await enterButton.waitFor({ state: 'visible', timeout: 15000 });
    console.log('Found enter button');
    await enterButton.click();

    // 3. Wait for navigation to /knowledge and the graph to render
    await page.waitForURL('**/knowledge**', { timeout: 15000 });
    console.log('Navigated to /knowledge');

    // Wait for a graph canvas or svg to appear
    await page.locator('canvas, svg, .graph, [class*="graph"], [class*="Graph"], [id*="graph"]').first().waitFor({ state: 'visible', timeout: 20000 });
    console.log('Graph element visible');

    // Extra wait for any animations / data loading
    await page.waitForTimeout(3000);

    // 4. Full-page screenshot
    await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-simplified.png', fullPage: true });
    console.log('Screenshot saved to D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-simplified.png');
  } catch (err) {
    console.error('Error:', err.message);
    // Save a debug screenshot on failure
    try {
      await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/knowledge-graph-error.png', fullPage: true });
      console.log('Debug screenshot saved to knowledge-graph-error.png');
    } catch {}
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
