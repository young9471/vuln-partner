const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  const screenshotDir = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots';

  try {
    // Step 1: Navigate to the landing page
    console.log('Navigating to http://127.0.0.1:3002...');
    await page.goto('http://127.0.0.1:3002', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    // Step 2: Try to click the first student role card with "进入" button
    let navigated = false;
    try {
      const enterButton = await page.locator('button:has-text("进入"), a:has-text("进入"), [data-testid*="enter"]').first();
      if (await enterButton.count() > 0) {
        console.log('Found "进入" button, clicking...');
        await enterButton.click();
        await page.waitForLoadState('networkidle');
        navigated = true;
      }
    } catch (e) {
      console.log('Could not find "进入" button, will navigate directly.');
    }

    if (!navigated) {
      console.log('Navigating directly to /digital-students...');
      await page.goto('http://127.0.0.1:3002/digital-students', { waitUntil: 'networkidle', timeout: 30000 });
    }

    // Step 3: Wait for the page to render fully
    console.log('Waiting for digital human page to render...');
    await page.waitForTimeout(3000);

    // Step 4: Take full-page screenshot of the digital human page
    const page1Path = path.join(screenshotDir, 'digital-human-page.png');
    console.log('Taking full-page screenshot: digital-human-page.png');
    await page.screenshot({ path: page1Path, fullPage: true });
    console.log('Saved: ' + page1Path);

    // Step 5: Click one of the orbital role buttons
    const roleButtons = [
      '预演员', '虚拟同学', '分层导师', '答辩评委', '出题助手', '靶场挑战官'
    ];
    let clicked = false;
    for (const role of roleButtons) {
      try {
        const btn = page.locator(`button:has-text("${role}"), [role="button"]:has-text("${role}"), .orbital-button:has-text("${role}"), text="${role}"`).first();
        if (await btn.count() > 0) {
          console.log(`Clicking orbital role button: ${role}`);
          await btn.click();
          clicked = true;
          break;
        }
      } catch (e) {
        // try next
      }
    }

    if (!clicked) {
      // Fallback: try any button that looks like a role selector
      const fallback = page.locator('button, [role="button"]').filter({ hasText: /预演员|虚拟同学|分层导师|答辩评委|出题助手|靶场挑战官/ }).first();
      if (await fallback.count() > 0) {
        console.log('Clicking fallback role button...');
        await fallback.click();
        clicked = true;
      }
    }

    if (!clicked) {
      console.log('WARNING: Could not find any orbital role button to click.');
    }

    // Step 6: Wait 2 seconds for the panel to open
    await page.waitForTimeout(2000);

    // Step 7: Take another screenshot
    const page2Path = path.join(screenshotDir, 'digital-human-role-panel.png');
    console.log('Taking screenshot: digital-human-role-panel.png');
    await page.screenshot({ path: page2Path, fullPage: true });
    console.log('Saved: ' + page2Path);

    console.log('E2E screenshot test completed successfully.');
  } catch (error) {
    console.error('Error during E2E test:', error.message);
    // Save error screenshot
    const errorPath = path.join(screenshotDir, 'error-state.png');
    await page.screenshot({ path: errorPath, fullPage: true });
    console.log('Error screenshot saved to: ' + errorPath);
  } finally {
    await browser.close();
  }
})();
