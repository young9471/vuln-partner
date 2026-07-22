// 分镜头录屏：每段独立 context + recordVideo，输出 1920x1080 webm
const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://localhost:3001';
const OUT = 'e2e-video/raw';
fs.mkdirSync(OUT, { recursive: true });

async function login(page, unionId) {
  await page.request.post(`${BASE}/api/demo-login`, { data: { unionId } });
}

async function shot(browser, name, unionId, fn, viewport = { width: 1920, height: 1080 }) {
  const ctx = await browser.newContext({
    viewport,
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await login(page, unionId);
  try {
    await fn(page);
  } catch (e) {
    console.error(name, 'shot error:', e.message);
  }
  const video = page.video();
  await ctx.close();
  const p = await video.path();
  fs.renameSync(p, `${OUT}/${name}.webm`);
  console.log('recorded', name);
}

(async () => {
  const browser = await chromium.launch();

  // ── 镜头2：知识图谱 · 学习路径（深链直达，栈溢出原理）──
  await shot(browser, 'shot2-graph', 'demo-s2', async (page) => {
    await page.goto(`${BASE}/knowledge?atom=45&mode=path`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    // 鼠标缓移到学习清单面板，从上滑到下
    await page.mouse.move(960, 540, { steps: 10 });
    await page.waitForTimeout(600);
    const panel = page.locator('text=学习清单').first();
    const box = await panel.boundingBox().catch(() => null);
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 15 });
      for (let i = 0; i < 5; i++) {
        await page.mouse.move(box.x + box.width / 2, box.y + 40 + i * 60, { steps: 12 });
        await page.waitForTimeout(450);
      }
    }
    // 点击清单中第 3 步查看详情
    const step3 = page.locator('text=汇编语言基础语法').first();
    if (await step3.count()) {
      await step3.click({ force: true }).catch(() => {});
      await page.waitForTimeout(2000);
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(1500);
  });

  // ── 镜头3：分步动画演示（栈溢出原理，自动播放）──
  await shot(browser, 'shot3-anim', 'demo-s2', async (page) => {
    await page.goto(`${BASE}/knowledge`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.getByText('动画演示', { exact: false }).first().click();
    await page.waitForTimeout(2000);
    const btn = page.locator('button:has-text("分步动画演示")').first();
    await btn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await btn.click();
    await page.waitForTimeout(1200);
    // 打开即自动播放（data.autoPlay），录 9 秒让步骤推进
    await page.waitForTimeout(9000);
  });

  // ── 镜头4：数字人伴学（轨道公转 → 激活 → 电流连接 → 对话）──
  await shot(browser, 'shot4-digital', 'demo-s2', async (page) => {
    await page.goto(`${BASE}/digital`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000); // 机器人呼吸 + 轨道公转
    // 悬停暂停轨道
    const roleBtn = page.locator('button:has-text("虚拟同学")').first();
    await roleBtn.hover({ force: true });
    await page.waitForTimeout(800);
    await roleBtn.click({ force: true });
    await page.waitForTimeout(1800); // 定格 + 电流连接
    await roleBtn.click({ force: true });
    await page.waitForTimeout(2200); // 聊天窗口打开
    const input = page.locator('input[placeholder*="对话"]');
    await input.click();
    await page.waitForTimeout(400);
    await input.pressSequentially('用一句话讲清楚 ROP 链是干什么的', { delay: 60 });
    await page.waitForTimeout(500);
    await input.press('Enter');
    await page.waitForTimeout(11000); // AI 回复过程（含 EQ 波形）
  });

  // ── 镜头5a：学生仪表盘 ──
  await shot(browser, 'shot5a-student', 'demo-s2', async (page) => {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    await page.mouse.move(960, 540, { steps: 8 });
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1200);
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(1200);
  });

  // ── 镜头5b：教师考核评估 ──
  await shot(browser, 'shot5b-teacher', 'demo-teacher', async (page) => {
    await page.goto(`${BASE}/assessment`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    await page.mouse.move(960, 540, { steps: 8 });
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1500);
  });

  // ── 镜头6：学习闭环（漏洞挖掘页）──
  await shot(browser, 'shot6-learning', 'demo-s2', async (page) => {
    await page.goto(`${BASE}/learning`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    await page.mouse.move(960, 540, { steps: 8 });
    await page.mouse.wheel(0, 350);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, -350);
    await page.waitForTimeout(1000);
  });

  await browser.close();
  console.log('all done');
})().catch((e) => { console.error(e); process.exit(1); });
