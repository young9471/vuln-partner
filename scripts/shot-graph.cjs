const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
  await page.request.post('http://localhost:3001/api/demo-login', { data: { unionId: 'demo-s2' } });
  const outDir = 'e2e-screenshots/graph';
  fs.mkdirSync(outDir, { recursive: true });

  const shots = [
    ['01-explore-selected', 'http://localhost:3001/knowledge?atom=45'],
    ['02-path-mode', 'http://localhost:3001/knowledge?atom=45&mode=path'],
    ['03-layer-mode', 'http://localhost:3001/knowledge?mode=layer'],
    ['04-layer-selected', 'http://localhost:3001/knowledge?atom=45&mode=layer'],
  ];
  for (const [name, url] of shots) {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${outDir}/${name}.png` });
    console.log('shot', name);
  }
  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
