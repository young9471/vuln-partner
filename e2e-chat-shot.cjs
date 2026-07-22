const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const page = await context.newPage();
  const OUT = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/';
  await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(3000);
  // 点击虚拟同学角色
  const role = page.locator('text=虚拟同学').first();
  if (await role.count()) { await role.click(); await page.waitForTimeout(2000); }
  // 点击列表中第一个会话
  const firstChat = page.locator('.cursor-pointer').first();
  if (await firstChat.count()) { await firstChat.click().catch(() => {}); await page.waitForTimeout(2500); }
  await page.screenshot({ path: OUT + 'digital-chat-messages.png' });
  await browser.close();
  console.log('DONE');
})();
