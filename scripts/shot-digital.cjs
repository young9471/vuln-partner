const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const outDir = 'e2e-screenshots/digital';
  fs.mkdirSync(outDir, { recursive: true });
  await page.screenshot({ path: `${outDir}/01-home.png` });

  // 第一次点击：激活角色（应定格在机器人正上方 + 电流相连）
  await page.locator('button:has-text("虚拟同学")').first().click({ force: true });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${outDir}/02-active.png` });

  // 再次点击：进入对话
  await page.locator('button:has-text("虚拟同学")').first().click({ force: true });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/03-chat.png` });

  // 发一条消息触发 speaking 状态
  const input = page.locator('input[placeholder*="对话"]');
  if (await input.count()) {
    await input.fill('你好，简单介绍一下你自己');
    await input.press('Enter');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${outDir}/04-chat-speaking.png` });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${outDir}/05-chat-replied.png` });
  }
  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
