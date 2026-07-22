const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const outDir = 'e2e-screenshots/dash';
  fs.mkdirSync(outDir, { recursive: true });

  // 学生视角
  let ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  let page = await ctx.newPage();
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  await page.goto('http://localhost:3001/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/01-student-dashboard.png`, fullPage: true });
  await page.goto('http://localhost:3001/assessment', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/02-student-assessment.png`, fullPage: true });
  await ctx.close();

  // 教师视角
  ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  page = await ctx.newPage();
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-teacher' } });
  await page.goto('http://localhost:3001/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/03-teacher-dashboard.png`, fullPage: true });
  await page.goto('http://localhost:3001/assessment', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/04-teacher-assessment.png`, fullPage: true });
  await ctx.close();

  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
