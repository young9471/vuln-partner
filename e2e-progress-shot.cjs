const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const page = await context.newPage();
  const OUT = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/';
  await page.goto('http://localhost:3001/knowledge', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: OUT + 'kg-final.png' });
  // 我的进阶标签
  const t = page.locator('button:has-text("我的进阶")').first();
  if (await t.count()) { await t.click(); await page.waitForTimeout(2000); }
  await page.screenshot({ path: OUT + 'progress-final.png' });
  await browser.close();
  console.log('DONE');
})();
