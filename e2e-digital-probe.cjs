// 数字人聊天问题复现探针：布局高度 / 滚动 / 删除按钮
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("dialog", (d) => d.accept()); // confirm 自动确认

  const resp = await page.request.post("http://localhost:3001/api/demo-login", {
    data: { unionId: "demo-s2" },
  });
  if (!resp.ok()) throw new Error("demo-login failed");

  await page.goto("http://localhost:3001/digital", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // 点击 预演员 轨道按钮
  await page.locator("text=预演员").first().click();
  await page.waitForTimeout(2500);

  const probe = await page.evaluate(() => {
    const overlay = document.querySelector(".absolute.inset-0.z-40");
    const panel = overlay?.querySelector(":scope > div.relative.flex-1");
    const msgDiv = panel?.querySelector(".flex-1.overflow-y-auto");
    const sidebarItems = overlay ? overlay.querySelectorAll(".group.flex.items-center") : [];
    const delBtns = overlay ? overlay.querySelectorAll('button[title="删除会话"]') : [];
    const firstItem = sidebarItems[0];
    return {
      viewportH: window.innerHeight,
      overlayH: overlay?.getBoundingClientRect().height,
      overlayTop: overlay?.getBoundingClientRect().top,
      panelH: panel?.getBoundingClientRect().height,
      msgClientH: msgDiv?.clientHeight,
      msgScrollH: msgDiv?.scrollHeight,
      msgOverflowY: msgDiv ? getComputedStyle(msgDiv).overflowY : null,
      msgChildCount: msgDiv?.firstElementChild?.children.length,
      sidebarCount: sidebarItems.length,
      delBtnCount: delBtns.length,
      delBtnVisible: delBtns[0] ? (() => { const r = delBtns[0].getBoundingClientRect(); return { w: r.width, h: r.height, opacity: getComputedStyle(delBtns[0]).opacity }; })() : null,
      bodyScrollH: document.body.scrollHeight,
      pageScrollY: window.scrollY,
      firstItemText: firstItem?.textContent?.slice(0, 30),
    };
  });
  console.log("PROBE:", JSON.stringify(probe, null, 1));

  await page.screenshot({ path: "e2e-screenshots/smoke/digital-chat-probe.png" });

  // 测试删除：点击第一个删除按钮，等网络响应
  if (probe.delBtnCount > 0) {
    const before = probe.sidebarCount;
    const [trpcResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("deleteChat"), { timeout: 8000 }).catch(() => null),
      page.locator('button[title="删除会话"]').first().click(),
    ]);
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => document.querySelectorAll(".group.flex.items-center").length);
    console.log("DELETE: before=", before, "after=", after, "trpcResp=", trpcResp ? trpcResp.status() : "none");
  }

  await browser.close();
  console.log("DONE");
})().catch((e) => { console.error("ERR", e); process.exit(1); });
