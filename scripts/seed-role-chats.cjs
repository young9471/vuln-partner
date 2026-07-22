// 给 6 个数字人角色各预置一条招牌对话（录屏时直接打开即有内容）
const { chromium } = require('playwright');

const ROLES = [
  { name: '预演员', q: '下周就要正式答辩了，帮我彩排一遍开场陈述吧' },
  { name: '答辩评委', q: '我准备了一段答辩陈述，你帮我挑挑毛病' },
  { name: '靶场挑战官', q: '有什么适合我水平的靶场挑战？' },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });

  for (const role of ROLES) {
    try {
      await page.goto('http://localhost:3001/digital', { waitUntil: 'networkidle' });
      await page.waitForTimeout(2200);
      const btn = page.locator(`button:has-text("${role.name}")`).first();
      await btn.click({ force: true });          // 激活
      await page.waitForTimeout(600);
      await btn.click({ force: true });          // 进入对话
      await page.waitForTimeout(1800);
      // 确保开新会话
      const newChat = page.getByRole('button', { name: '新会话', exact: true });
      if (await newChat.count()) { await newChat.click(); await page.waitForTimeout(1500); }
      const input = page.locator('input[placeholder*="对话"]');
      await input.click();
      await input.pressSequentially(role.q, { delay: 25 });
      await input.press('Enter');
      // 等 AI 回复（消息区出现新气泡）
      await page.waitForTimeout(16000);
      console.log('seeded', role.name);
    } catch (e) {
      console.error('seed fail', role.name, e.message);
    }
  }
  await browser.close();
  console.log('all done');
})().catch((e) => { console.error(e); process.exit(1); });
