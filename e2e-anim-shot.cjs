// 动画演示页验收：列表 + 打开 atom61（ROP链构造）动画对话框
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));

  // demo 登录（学生）
  const resp = await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-s2" },
  });
  if (!resp.ok()) throw new Error("demo-login failed: " + resp.status());

  await page.goto("http://localhost:3001/knowledge", { waitUntil: "networkidle" });

  // 切到动画演示 tab
  await page.getByRole("tab", { name: /动画演示/ }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "e2e-screenshots/smoke/anim-tab-fixed.png", fullPage: false });

  // 打印当前 tab 内的卡片标题，确认没有错挂
  const titles = await page.$$eval(".grid.grid-cols-3 .card-hover, .grid.grid-cols-3 [class*=Card]",
    (els) => els.map((e) => e.textContent.slice(0, 40))).catch(() => ["<selector-miss>"]);
  console.log("CARDS:", JSON.stringify(titles, null, 1));

  // 打开 ROP链构造 卡片
  const rop = page.locator("text=ROP链构造").first();
  if (await rop.count()) {
    await rop.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "e2e-screenshots/smoke/anim-rop-dialog.png", fullPage: false });
  } else {
    console.log("ROP card not found");
  }

  console.log("CONSOLE_ERRORS:", errors.length, errors.slice(0, 5));
  await browser.close();
  console.log("DONE");
})();
