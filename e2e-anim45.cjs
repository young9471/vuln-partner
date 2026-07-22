// 验收示范动画：打开 atom45 栈溢出原理动画，逐步截图
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
  page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 150)));

  await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-s2" },
  });
  await page.goto("http://localhost:3001/knowledge", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: /动画演示/ }).click();
  await page.waitForTimeout(1200);

  const card = page.locator(".card-hover", { hasText: "栈溢出原理" }).first();
  await card.scrollIntoViewIfNeeded();
  await card.getByText("分步动画演示").click();
  await page.waitForTimeout(1500);

  // autoPlay 已启动，先暂停再逐步截图
  const pauseBtn = page.locator("button", { hasText: "暂停" });
  if (await pauseBtn.count()) await pauseBtn.click();

  for (let i = 1; i <= 5; i++) {
    await page.screenshot({ path: `e2e-screenshots/smoke/anim45-step${i}.png` });
    const next = page.locator("button", { hasText: "下一步" });
    if (i < 5 && (await next.isEnabled())) {
      await next.click();
      await page.waitForTimeout(700);
    }
  }
  console.log("DONE");
  await browser.close();
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
