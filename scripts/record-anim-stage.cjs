// v3.1 动画镜头：CSS 注入让动画舞台原生撑满 1920x1080（隐藏弹窗外壳/侧栏/控制条）
const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://localhost:3001';
const OUT = 'e2e-video/raw3';
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
  });
  const page = await ctx.newPage();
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

  await page.addStyleTag({ content: `
    [role="dialog"] {
      left: 0 !important; top: 0 !important; transform: none !important; translate: none !important;
      max-width: none !important; width: 100vw !important; height: 100vh !important;
      border-radius: 0 !important; padding: 0 !important; border: none !important;
    }
    [role="dialog"] > div:first-child { display: none !important; }          /* 弹窗标题栏 */
    [role="dialog"] > div:nth-child(2) { padding: 0 !important; }            /* 内容区内边距 */
    [role="dialog"] .w-56 { display: none !important; }                      /* 左侧步骤面板 */
    [role="dialog"] .justify-between { display: none !important; }           /* 播放器顶栏 */
    [role="dialog"] .justify-center.gap-3 { display: none !important; }      /* 底部控制按钮 */
    [role="dialog"] .flex-1.rounded-xl { border-radius: 0 !important; border: none !important; }
  `});
  await page.waitForTimeout(1000);
  // 从头播放：点一次"重新开始"若可见（被隐藏则靠自动播放），录 15 秒覆盖多个步骤
  await page.waitForTimeout(15000);

  const video = page.video();
  await ctx.close();
  await browser.close();
  fs.renameSync(await video.path(), `${OUT}/v3-anim-stage.webm`);
  console.log('recorded v3-anim-stage');
})().catch((e) => { console.error(e); process.exit(1); });
