// 用 demo-teacher 复现：多会话 + 有消息的会话
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 200)));

  await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-teacher" },
  });

  await page.goto("http://localhost:3001/digital", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.locator("text=预演员").first().click();
  await page.waitForTimeout(3000);

  const probe = await page.evaluate(() => {
    const overlay = document.querySelector(".absolute.inset-0.z-40");
    const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
    const items = overlay ? overlay.querySelectorAll(".group.flex.items-center") : [];
    const msgs = msgDiv ? msgDiv.querySelectorAll(":scope > div > div") : [];
    return {
      viewportH: window.innerHeight,
      overlayH: overlay?.getBoundingClientRect().height,
      overlayTop: overlay?.getBoundingClientRect().top,
      msgClientH: msgDiv?.clientHeight,
      msgScrollH: msgDiv?.scrollHeight,
      msgScrollTop: msgDiv?.scrollTop,
      msgBubbleCount: msgs.length,
      sidebarCount: items.length,
      pageScrollY: window.scrollY,
      bodyScrollH: document.body.scrollHeight,
    };
  });
  console.log("PROBE_TEACHER:", JSON.stringify(probe, null, 1));
  await page.screenshot({ path: "e2e-screenshots/smoke/digital-teacher-chat.png" });

  // 点击侧栏第一个会话，观察消息渲染
  const firstChat = page.locator(".group.flex.items-center").first();
  await firstChat.click();
  await page.waitForTimeout(1500);
  const probe2 = await page.evaluate(() => {
    const overlay = document.querySelector(".absolute.inset-0.z-40");
    const msgDiv = overlay?.querySelector(".flex-1.overflow-y-auto");
    return {
      msgClientH: msgDiv?.clientHeight,
      msgScrollH: msgDiv?.scrollHeight,
      msgScrollTop: msgDiv?.scrollTop,
      innerTextPreview: msgDiv?.innerText?.slice(0, 120),
    };
  });
  console.log("AFTER_CLICK:", JSON.stringify(probe2, null, 1));
  await page.screenshot({ path: "e2e-screenshots/smoke/digital-teacher-chat2.png" });

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
