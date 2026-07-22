const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const page = await context.newPage();
  await page.goto('http://localhost:3001/knowledge', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/kg-after-label-fix.png' });
  await browser.close();
  console.log('DONE');
})();
