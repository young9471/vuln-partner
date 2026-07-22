// v2 宣传片录屏：kinetic 片头 + 6 个角色聊天镜头
const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://localhost:3001';
const OUT = 'e2e-video/raw2';
fs.mkdirSync(OUT, { recursive: true });

const ROLES = ['预演员', '虚拟同学', '分层导师', '答辩评委', '出题助手', '靶场挑战官'];

async function shot(ctxOpts, name, fn) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
    ...ctxOpts,
  });
  const page = await ctx.newPage();
  try { await fn(page); } catch (e) { console.error(name, 'err:', e.message); }
  const video = page.video();
  await ctx.close();
  await browser.close();
  fs.renameSync(await video.path(), `${OUT}/${name}.webm`);
  console.log('recorded', name);
}

(async () => {
  // kinetic 片头文字（2.5s）
  await shot({}, 'v2-intro-text', async (page) => {
    await page.goto('file:///D:/CC-PR/Vuln_partner/app/e2e-video/kinetic-intro.html');
    await page.waitForTimeout(2500);
  });

  // 片头 Logo（2s，静态页录屏即可）
  await shot({}, 'v2-intro-logo', async (page) => {
    await page.goto('file:///D:/CC-PR/Vuln_partner/app/e2e-video/intro.html');
    await page.waitForTimeout(2000);
  });

  // 片尾（4.5s）
  await shot({}, 'v2-outro', async (page) => {
    await page.goto('file:///D:/CC-PR/Vuln_partner/app/e2e-video/outro.html');
    await page.waitForTimeout(4500);
  });

  // 数字人主页 hero：机器人 + 轨道公转（6s，不动鼠标）
  await shot({}, 'v2-hero', async (page) => {
    await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
    await page.goto(`${BASE}/digital`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(6000);
  });

  // 6 个角色聊天镜头
  for (const role of ROLES) {
    await shot({}, `v2-role-${role}`, async (page) => {
      await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
      await page.goto(`${BASE}/digital`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2200);
      const btn = page.locator(`button:has-text("${role}")`).first();
      await btn.click({ force: true });
      await page.waitForTimeout(400);
      await btn.click({ force: true });
      await page.waitForTimeout(2000);
      // 点开侧边栏第一条该角色会话（预置的招牌对话）
      const firstChat = page.locator('.group.flex.items-center button.flex-1').first();
      if (await firstChat.count()) { await firstChat.click(); await page.waitForTimeout(1500); }
      // 缓慢滚动到对话底部并停留
      await page.mouse.move(1200, 500, { steps: 6 });
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(3500);
    });
  }
  console.log('all done');
})().catch((e) => { console.error(e); process.exit(1); });
