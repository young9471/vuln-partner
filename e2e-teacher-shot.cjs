const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-teacher' } });
  const page = await context.newPage();
  const OUT = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/';
  await page.goto('http://localhost:3001/learning', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + 'teacher-learning.png' });
  await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + 'teacher-digital.png' });
  await browser.close();
  console.log('DONE');
})();
