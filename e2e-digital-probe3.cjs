// 复现：长会话（50 条消息）的渲染与滚动
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("dialog", (d) => d.accept());

  await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-teacher" },
  });
  await page.goto("http://localhost:3001/digital", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.locator("text=预演员").first().click();
  await page.waitForTimeout(2500);

  // 侧栏第一个会话（最新，即刚注入的 81）— 但 mount 又自动新建了一个空会话，找含消息的那个
  const probe1 = await page.evaluate(() => {
    const overlay = document.querySelector(".absolute.inset-0.z-40");
    const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
    const items = [...overlay.querySelectorAll(".group.flex.items-center")];
    return {
      sidebarCount: items.length,
      activeTitle: overlay.querySelector(".text-sm.font-medium.text-white")?.textContent,
      msgClientH: msgDiv?.clientHeight,
      msgScrollH: msgDiv?.scrollHeight,
      msgScrollTop: msgDiv?.scrollTop,
      bubbleCount: msgDiv?.querySelectorAll(".max-w-\\[70\\%\\]").length,
    };
  });
  console.log("OPEN:", JSON.stringify(probe1));

  // 点击侧栏中"第25条回答"所在的会话（81）— 通过预览文本定位
  const target = page.locator(".group.flex.items-center", { hasText: "第25条回答" }).first();
  if (await target.count()) {
    await target.click();
    await page.waitForTimeout(2000);
    const probe2 = await page.evaluate(() => {
      const overlay = document.querySelector(".absolute.inset-0.z-40");
      const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
      return {
        msgClientH: msgDiv?.clientHeight,
        msgScrollH: msgDiv?.scrollHeight,
        msgScrollTop: msgDiv?.scrollTop,
        bubbleCount: msgDiv?.querySelectorAll('[class*="max-w-["]').length,
        firstVisibleText: msgDiv?.innerText?.slice(0, 80),
      };
    });
    console.log("LONG_CHAT:", JSON.stringify(probe2));
    await page.screenshot({ path: "e2e-screenshots/smoke/digital-long-chat.png" });

    // 尝试向上滚动
    await page.evaluate(() => {
      const overlay = document.querySelector(".absolute.inset-0.z-40");
      const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
      msgDiv.scrollTop = 0;
    });
    await page.waitForTimeout(800);
    const probe3 = await page.evaluate(() => {
      const overlay = document.querySelector(".absolute.inset-0.z-40");
      const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
      return { scrollTopAfterManual: msgDiv?.scrollTop, firstText: msgDiv?.innerText?.slice(0, 60) };
    });
    console.log("SCROLL_UP:", JSON.stringify(probe3));
    await page.screenshot({ path: "e2e-screenshots/smoke/digital-long-chat-top.png" });
  } else {
    console.log("stuffed chat not found in sidebar");
  }

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
