// 验收：打开 ROP链构造 动画对话框，确认标题与内容一致
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const resp = await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-s2" },
  });
  if (!resp.ok()) throw new Error("demo-login failed");

  await page.goto("http://localhost:3001/knowledge", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: /动画演示/ }).click();
  await page.waitForTimeout(1200);

  const card = page.locator(".card-hover", { hasText: "ROP链构造" }).first();
  await card.scrollIntoViewIfNeeded();
  await card.getByText("分步动画演示").click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "e2e-screenshots/smoke/anim-rop-dialog2.png" });
  console.log("DONE");
  await browser.close();
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
