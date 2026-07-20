const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  await page.goto('http://localhost:3001/knowledge', { waitUntil: 'networkidle' });
  await page.getByText('动画演示', { exact: false }).first().click();
  await page.waitForTimeout(1500);
  const card = page.locator('div', { hasText: '整数溢出类型' }).filter({ has: page.locator('button:has-text("分步动画演示")') }).last();
  await card.locator('button:has-text("分步动画演示")').click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'e2e-screenshots/anims/anim55-step1.png' });
  await browser.close();
})();
