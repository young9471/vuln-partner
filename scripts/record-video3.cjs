// v3 宣传片补录：知识图谱三视图（探索/学习路径/层级）+ 动画全屏镜头
const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://localhost:3001';
const OUT = 'e2e-video/raw3';
fs.mkdirSync(OUT, { recursive: true });

async function shot(name, fn) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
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
  // 1. 图谱探索全景（选中栈溢出原理，8s）
  await shot('v3-graph-explore', async (page) => {
    await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
    await page.goto(`${BASE}/knowledge?atom=45`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000); // 等图谱力导布局稳定
    await page.mouse.move(960, 600, { steps: 8 });
    await page.waitForTimeout(4000);
  });

  // 2. 学习路径视图（8s）
  await shot('v3-graph-path', async (page) => {
    await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
    await page.goto(`${BASE}/knowledge?atom=45&mode=path`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    await page.mouse.move(1100, 550, { steps: 8 });
    await page.waitForTimeout(4000);
  });

  // 3. 层级视图（8s）
  await shot('v3-graph-layer', async (page) => {
    await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
    await page.goto(`${BASE}/knowledge?atom=45&mode=layer`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    await page.mouse.move(1000, 550, { steps: 8 });
    await page.waitForTimeout(4000);
  });

  // 4. 动画全屏（打开分步动画 → 点全屏 → 录 12s 让步骤推进）
  await shot('v3-anim-full', async (page) => {
    await page.request.post(`${BASE}/api/demo-login`, { data: { unionId: 'demo-s2' } });
    await page.goto(`${BASE}/knowledge`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.getByText('动画演示', { exact: false }).first().click();
    await page.waitForTimeout(2000);
    const btn = page.locator('button:has-text("分步动画演示")').first();
    await btn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await btn.click();
    await page.waitForTimeout(1500);
    // 点击全屏按钮（Maximize2 图标）
    const fsBtn = page.locator('button:has(svg.lucide-maximize-2)').first();
    if (await fsBtn.count()) { await fsBtn.click(); console.log('fullscreen clicked'); }
    await page.waitForTimeout(12000);
  });

  console.log('all done');
})().catch((e) => { console.error(e); process.exit(1); });
