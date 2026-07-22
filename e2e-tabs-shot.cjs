const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const page = await context.newPage();
  const OUT = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots/smoke/';

  // 数字人：点击角色进入聊天面板
  await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(3000);
  const role = page.locator('text=虚拟同学').first();
  if (await role.count()) { await role.click(); await page.waitForTimeout(2500); }
  await page.screenshot({ path: OUT + 'digital-chat-panel.png' });

  // 知识页各标签
  await page.goto('http://localhost:3001/knowledge', { waitUntil: 'networkidle', timeout: 25000 });
  await page.waitForTimeout(2000);
  for (const [tab, file] of [['知识原子', 'k-tab-atoms.png'], ['动画演示', 'k-tab-anim.png'], ['我的进阶', 'k-tab-progress.png'], ['自学包', 'k-tab-packs.png']]) {
    const t = page.locator(`button:has-text("${tab}")`).first();
    if (await t.count()) { await t.click(); await page.waitForTimeout(1800); }
    await page.screenshot({ path: OUT + file });
  }
  await browser.close();
  console.log('DONE');
})();
