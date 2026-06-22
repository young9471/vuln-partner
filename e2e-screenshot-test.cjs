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

    // Step 2: Click the first student role card (赵思远)
    console.log('Looking for student role card...');
    const studentCard = page.locator('text=赵思远').first();
    if (await studentCard.count() > 0) {
      console.log('Found "赵思远" student card, clicking...');
      await studentCard.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(3000);
    }

    // Step 2b: Click "漏洞伴学数字人" in the left sidebar
    console.log('Looking for "漏洞伴学数字人" menu item...');
    const digitalHumanMenu = page.locator('text=漏洞伴学数字人').first();
    if (await digitalHumanMenu.count() > 0) {
      console.log('Found menu item, clicking...');
      await digitalHumanMenu.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(4000);
    } else {
      console.log('Menu item not found on this page.');
    }

    // Step 3: Wait for the page to render fully
    console.log('Waiting for digital human page to render...');
    await page.waitForTimeout(4000);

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
        const btn = page.locator(`button:has-text("${role}")`).first();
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
      // Fallback: try any element containing the role text
      for (const role of roleButtons) {
        try {
          const btn = page.locator(`* >> text="${role}"`).first();
          if (await btn.count() > 0) {
            console.log(`Clicking fallback element with text: ${role}`);
            await btn.click();
            clicked = true;
            break;
          }
        } catch (e) {
          // try next
        }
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
