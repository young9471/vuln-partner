const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  await page.goto('http://localhost:3001/knowledge', { waitUntil: 'networkidle' });
  await page.getByText('动画演示', { exact: false }).first().click();
  await page.waitForTimeout(2000);
  const outDir = 'e2e-screenshots/anims';
  fs.mkdirSync(outDir, { recursive: true });
  const buttons = page.locator('button:has-text("分步动画演示")');
  const count = await buttons.count();
  console.log('cards:', count);
  const report = [];
  for (let i = 0; i < count; i++) {
    const btn = buttons.nth(i);
    const card = btn.locator('xpath=ancestor::*[self::div or self::article][.//h3 or .//h4 or .//*[@class][contains(@class,"font")]][1]');
    // fallback: walk up until we find a container with a bold title
    let title = 'anim' + i;
    let el = btn;
    for (let up = 0; up < 6; up++) {
      el = el.locator('xpath=..');
      const t = await el.locator('h3, h4, [class*="font-semibold"], [class*="font-bold"]').first().textContent().catch(() => null);
      if (t && t.trim().length > 1 && !t.includes('动画演示') && !t.includes('步骤')) { title = t.trim(); break; }
    }
    await btn.click();
    await page.waitForTimeout(900);
    // stop autoplay to control steps
    const pauseBtn = page.locator('button:has-text("暂停")');
    if (await pauseBtn.count()) await pauseBtn.click();
    const counter = await page.locator('text=/步骤 \\d+ \\/ \\d+/').first().textContent().catch(() => '');
    const m = counter && counter.match(/\/\s*(\d+)/);
    const total = m ? parseInt(m[1]) : 1;
    const safe = title.replace(/[\\/:*?"<>|]/g, '_');
    for (let s = 0; s < total; s++) {
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${outDir}/${String(i).padStart(2, '0')}-${safe}-step${s + 1}.png` });
      if (s < total - 1) {
        await page.locator('button:has-text("下一步")').click();
      }
    }
    report.push(`${i}: ${title} (${total} steps)`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // if dialog still open, click the X
    const close = page.locator('[role="dialog"] button:has(svg)').last();
    if (await page.locator('[role="dialog"]').count()) { await close.click().catch(() => {}); await page.waitForTimeout(300); }
  }
  console.log(report.join('\n'));
  await browser.close();
})();
