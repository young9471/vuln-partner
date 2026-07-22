const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const page = await context.newPage();
  const OUT = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/';
  await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(3000);
  // 点击分层导师角色进入聊天
  const role = page.locator('text=分层导师').first();
  if (await role.count()) { await role.click(); await page.waitForTimeout(2500); }
  await page.screenshot({ path: OUT + 'digital-empty-state.png' });
  await browser.close();
  console.log('DONE');
})();
