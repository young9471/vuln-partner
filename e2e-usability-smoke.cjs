// 可用性冒烟测试：登录两类角色，遍历核心页面，截图并收集控制台错误
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:3001';
const OUT = path.join(__dirname, 'e2e-screenshots', 'smoke');

const PAGES = [
  { key: 'dashboard', path: '/', name: '仪表盘' },
  { key: 'learning', path: '/learning', name: '学情分析' },
  { key: 'knowledge', path: '/knowledge', name: '知识原子' },
  { key: 'digital', path: '/digital', name: '数字人伴学' },
  { key: 'assessment', path: '/assessment', name: '考核评估' },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const report = [];

  for (const role of ['demo-teacher', 'demo-s2']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    // 通过 demo-login 获取会话 cookie
    const loginResp = await context.request.post(`${BASE}/api/demo-login`, {
      data: { unionId: role },
    });
    const loginOk = loginResp.ok();
    report.push({ role, step: 'login', ok: loginOk });

    for (const p of PAGES) {
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
      page.on('pageerror', (e) => consoleErrors.push('PAGEERROR: ' + String(e).slice(0, 200)));
      try {
        const resp = await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle', timeout: 25000 });
        await page.waitForTimeout(2500);
        const shot = path.join(OUT, `${role}-${p.key}.png`);
        await page.screenshot({ path: shot });
        report.push({ role, page: p.key, status: resp.status(), errors: consoleErrors.slice(0, 5) });
      } catch (e) {
        report.push({ role, page: p.key, status: 'NAV_FAIL', errors: [String(e).slice(0, 200)] });
      }
      await page.close();
    }
    await context.close();
  }

  // 未登录访问登录页
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const lp = await ctx2.newPage();
  await lp.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {});
  await lp.waitForTimeout(1500);
  await lp.screenshot({ path: path.join(OUT, 'login-page.png') });
  await ctx2.close();

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
})();
