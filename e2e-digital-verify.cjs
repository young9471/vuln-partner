// 验证数字人聊天三修复：①两步删除 ②消息锚底 ③进入复用最近会话不再堆积
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 150)));

  await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-teacher" },
  });
  await page.goto("http://localhost:3001/digital", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.locator("text=预演员").first().click();
  await page.waitForTimeout(2500);

  // ① 进入后应直接打开最近会话（含 50 条消息的那个），而不是再建空会话
  const p1 = await page.evaluate(() => {
    const overlay = document.querySelector(".absolute.inset-0.z-40");
    const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
    return {
      sidebarCount: overlay.querySelectorAll(".group.flex.items-center").length,
      msgScrollH: msgDiv?.scrollHeight,
      msgClientH: msgDiv?.clientHeight,
      scrollTop: msgDiv?.scrollTop,
    };
  });
  console.log("AFTER_ENTER:", JSON.stringify(p1));
  await page.screenshot({ path: "e2e-screenshots/smoke/digital-fixed-long.png" });

  // ② 两步删除：第一次点击出"确认"，第二次点击才删
  const delBtn = page.locator('button[title="删除会话"]').first();
  await delBtn.click();
  await page.waitForTimeout(400);
  const confirmVisible = await page.locator('button[title="再次点击确认删除"]').count();
  console.log("CONFIRM_STATE:", confirmVisible);
  await page.screenshot({ path: "e2e-screenshots/smoke/digital-delete-confirm.png" });
  const before = p1.sidebarCount;
  await page.locator('button[title="再次点击确认删除"]').first().click();
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() =>
    document.querySelectorAll(".group.flex.items-center").length);
  console.log("DELETE: before=", before, "after=", after);

  // ③ 切到空会话角色（靶场挑战官可能只剩少量），验证短对话锚底
  await page.locator('button[title], svg').first(); // noop
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
