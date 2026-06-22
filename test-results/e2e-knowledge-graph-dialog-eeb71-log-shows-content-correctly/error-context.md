# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e\knowledge-graph-dialog.spec.ts >> knowledge graph dialog shows content correctly
- Location: e2e\knowledge-graph-dialog.spec.ts:6:1

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - img [ref=e10]
      - generic [ref=e12]:
        - heading "漏洞伙伴" [level=1] [ref=e13]
        - paragraph [ref=e14]: VulnPartner
    - navigation [ref=e18]:
      - generic [ref=e19]: 主菜单
      - link "仪表盘" [ref=e20] [cursor=pointer]:
        - /url: /
        - button "仪表盘" [ref=e21]:
          - img
          - generic [ref=e22]: 仪表盘
      - link "学情分析" [ref=e23] [cursor=pointer]:
        - /url: /learning
        - button "学情分析" [ref=e24]:
          - img
          - generic [ref=e25]: 学情分析
      - link "知识原子" [ref=e26] [cursor=pointer]:
        - /url: /knowledge
        - button "知识原子" [ref=e27]:
          - img
          - generic [ref=e29]: 知识原子
          - img
      - link "漏洞伴学数字人" [ref=e30] [cursor=pointer]:
        - /url: /digital
        - button "漏洞伴学数字人" [ref=e31]:
          - img
          - generic [ref=e32]: 漏洞伴学数字人
      - link "考核评估" [ref=e33] [cursor=pointer]:
        - /url: /assessment
        - button "考核评估" [ref=e34]:
          - img
          - generic [ref=e35]: 考核评估
    - generic [ref=e36]:
      - generic [ref=e38]:
        - img [ref=e41]
        - generic [ref=e45]:
          - paragraph [ref=e46]: 李教授
          - paragraph [ref=e47]: 教师
      - generic [ref=e48]:
        - button [ref=e49] [cursor=pointer]:
          - img
        - button [ref=e50] [cursor=pointer]:
          - img
  - main [ref=e51]:
    - generic [ref=e52]:
      - generic [ref=e53]:
        - generic [ref=e54]:
          - img [ref=e55]
          - generic [ref=e58]: AI赋能网络安全教学平台
        - generic [ref=e59]: 教师端
      - generic [ref=e60]:
        - generic [ref=e61]: 系统运行正常
        - generic [ref=e65]: 漏洞挖掘与应用课程
    - generic [ref=e68]:
      - generic [ref=e69]:
        - generic [ref=e70]:
          - heading "知识原子" [level=1] [ref=e71]:
            - img [ref=e73]
            - text: 知识原子
          - paragraph [ref=e75]: 《软件逆向与漏洞分析利用》 — 105个知识原子，前置关联，个性化进阶
        - generic [ref=e76]:
          - button "管理前置关系" [ref=e77] [cursor=pointer]:
            - img
            - text: 管理前置关系
          - button "创建自学包" [ref=e78] [cursor=pointer]:
            - img
            - text: 创建自学包
          - button "创建知识原子" [ref=e79] [cursor=pointer]:
            - img
            - text: 创建知识原子
      - generic [ref=e80]:
        - tablist [ref=e81]:
          - tab "知识图谱" [selected] [ref=e82] [cursor=pointer]:
            - img
            - text: 知识图谱
          - tab "知识原子" [ref=e83] [cursor=pointer]:
            - img
            - text: 知识原子
          - tab "动画演示" [ref=e84] [cursor=pointer]:
            - img
            - text: 动画演示
          - tab "自学包" [ref=e85] [cursor=pointer]:
            - img
            - text: 自学包
        - tabpanel "知识图谱" [ref=e86]:
          - generic [ref=e87]:
            - generic [ref=e89]:
              - generic [ref=e90]:
                - generic [ref=e91]:
                  - img [ref=e92]
                  - heading "知识图谱" [level=2] [ref=e95]
                - paragraph [ref=e96]: 探索软件逆向与漏洞分析的知识宇宙，追踪你的学习足迹
              - generic [ref=e98]:
                - generic [ref=e101]: 基础知识
                - generic [ref=e104]: 逆向工程
                - generic [ref=e107]: 漏洞利用
                - generic [ref=e110]: 安全防御
                - generic [ref=e113]: 实战应用
            - generic [ref=e115]:
              - generic [ref=e117]:
                - button "放大" [ref=e118] [cursor=pointer]:
                  - img [ref=e119]
                - generic [ref=e122]: 100%
                - button "缩小" [ref=e123] [cursor=pointer]:
                  - img [ref=e124]
                - button "重置视图" [ref=e127] [cursor=pointer]:
                  - img [ref=e128]
              - generic [ref=e132]:
                - heading "知识统计" [level=4] [ref=e133]
                - generic [ref=e134]:
                  - generic [ref=e135]:
                    - generic [ref=e138]: 总节点
                    - generic [ref=e139]: "105"
                  - generic [ref=e140]:
                    - generic [ref=e143]: 已掌握
                    - generic [ref=e144]: "0"
                  - generic [ref=e145]:
                    - generic [ref=e148]: 学习中
                    - generic [ref=e149]: "0"
                - generic [ref=e150]:
                  - generic [ref=e151]: 领域分布
                  - generic [ref=e152]:
                    - generic [ref=e153]:
                      - generic [ref=e155]: 基础知识
                      - generic [ref=e156]: 0/21
                    - generic [ref=e157]:
                      - generic [ref=e159]: 逆向工程
                      - generic [ref=e160]: 0/25
                    - generic [ref=e161]:
                      - generic [ref=e163]: 漏洞利用
                      - generic [ref=e164]: 0/26
                    - generic [ref=e165]:
                      - generic [ref=e167]: 安全防御
                      - generic [ref=e168]: 0/15
                    - generic [ref=e169]:
                      - generic [ref=e171]: 实战应用
                      - generic [ref=e172]: 0/18
              - generic [ref=e174]:
                - img [ref=e175]
                - text: 点击节点查看详情，拖拽调整布局
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | const BASE_URL = 'http://127.0.0.1:3002';
  4   | const SCREENSHOT_DIR = 'D:/CC-PR/Vuln_partner/app/e2e-screenshots';
  5   | 
  6   | test('knowledge graph dialog shows content correctly', async ({ page }) => {
  7   |   // Collect console errors
  8   |   const consoleErrors: string[] = [];
  9   |   page.on('console', msg => {
  10  |     if (msg.type() === 'error') {
  11  |       consoleErrors.push(msg.text());
  12  |     }
  13  |   });
  14  | 
  15  |   // 1. Navigate to the knowledge graph page
  16  |   await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  17  | 
  18  |   // 1b. If the page shows a role-selection landing, pick the first role to enter the app
  19  |   const roleCards = page.locator('text=/进入|选择|登录/i').first();
  20  |   if (await roleCards.isVisible({ timeout: 3000 }).catch(() => false)) {
  21  |     await roleCards.click();
  22  |     await page.waitForLoadState('networkidle');
  23  |   }
  24  | 
  25  |   // 1c. Wait for the page to settle and check if we are still on the landing page
  26  |   await page.waitForTimeout(2000);
  27  |   const currentUrl = page.url();
  28  |   console.log('Current URL after navigation:', currentUrl);
  29  | 
  30  |   // If still on login/landing, click the first role card more precisely
  31  |   if (currentUrl.includes('/login') || currentUrl === BASE_URL + '/') {
  32  |     const firstRole = page.locator('button:has-text("进入"), a:has-text("进入"), .role-card, [class*="role"]').first();
  33  |     if (await firstRole.isVisible({ timeout: 3000 }).catch(() => false)) {
  34  |       await firstRole.click();
  35  |       await page.waitForLoadState('networkidle');
  36  |       await page.waitForTimeout(2000);
  37  |     }
  38  |   }
  39  | 
  40  |   // 1d. Navigate explicitly to /knowledge after entering the app (in case landing redirected elsewhere)
  41  |   await page.goto(`${BASE_URL}/knowledge`, { waitUntil: 'networkidle' });
  42  | 
  43  |   // 1e. Wait for the graph container to be present before taking screenshots
  44  |   await page.waitForSelector('canvas, svg, .graph-canvas, .knowledge-graph canvas, .graph-container', { timeout: 15000 });
  45  |   await page.waitForTimeout(3000); // allow graph to render fully
  46  | 
  47  |   // 2. Wait for the page to load (networkidle above helps, but also wait for a key element)
  48  |   // The knowledge graph may render in a div with a canvas or in a WebGL container
  49  |   await expect(page.locator('canvas, [data-testid="knowledge-graph"], .knowledge-graph, .graph-container, svg').first()).toBeVisible({ timeout: 15000 });
  50  | 
  51  |   // 3. Click on a node in the center area of the canvas
  52  |   const canvas = page.locator('canvas, svg, .graph-canvas, .knowledge-graph canvas').first();
  53  |   await expect(canvas).toBeVisible();
  54  |   const canvasBox = await canvas.boundingBox();
  55  |   if (canvasBox) {
  56  |     // Click near the center of the canvas (where a node is likely located)
  57  |     await page.mouse.click(
  58  |       canvasBox.x + canvasBox.width / 2,
  59  |       canvasBox.y + canvasBox.height / 2
  60  |     );
  61  |   }
  62  | 
  63  |   // 4. Wait 3 seconds for the dialog to fully render
  64  |   await page.waitForTimeout(3000);
  65  | 
  66  |   // 5. Take a full-page screenshot
  67  |   await page.screenshot({ path: `${SCREENSHOT_DIR}/knowledge-graph-dialog-content.png`, fullPage: true });
  68  | 
  69  |   // 6. Verify dialog shows atom title, content, and action buttons
  70  |   const dialog = page.locator('dialog, [role="dialog"], .dialog, .modal, [class*="dialog"], [class*="modal"]').first();
  71  |   const dialogVisible = await dialog.isVisible().catch(() => false);
  72  |   console.log('Dialog visible:', dialogVisible);
  73  | 
  74  |   if (dialogVisible) {
  75  |     // Check for title
  76  |     const title = dialog.locator('h1, h2, h3, .title, [class*="title"]').first();
  77  |     const titleText = await title.textContent().catch(() => null);
  78  |     console.log('Dialog title:', titleText);
  79  |     expect(titleText).not.toBeNull();
  80  |     expect(titleText?.trim().length).toBeGreaterThan(0);
  81  | 
  82  |     // Check for content
  83  |     const content = dialog.locator('p, .content, [class*="content"], .description, [class*="description"]').first();
  84  |     const contentText = await content.textContent().catch(() => null);
  85  |     console.log('Dialog content:', contentText);
  86  |     expect(contentText).not.toBeNull();
  87  |     expect(contentText?.trim().length).toBeGreaterThan(0);
  88  | 
  89  |     // Check for action buttons
  90  |     const buttons = dialog.locator('button, [role="button"], a[class*="button"]').first();
  91  |     const buttonsVisible = await buttons.isVisible().catch(() => false);
  92  |     console.log('Action buttons visible:', buttonsVisible);
  93  |     expect(buttonsVisible).toBe(true);
  94  |   } else {
  95  |     // Fallback: check if any overlay/popup appeared
  96  |     const overlay = page.locator('.overlay, .popup, [class*="overlay"], [class*="popup"]').first();
  97  |     const overlayVisible = await overlay.isVisible().catch(() => false);
  98  |     console.log('Overlay/popup visible:', overlayVisible);
> 99  |     expect(overlayVisible).toBe(true);
      |                            ^ Error: expect(received).toBe(expected) // Object.is equality
  100 |   }
  101 | 
  102 |   // Report console errors
  103 |   if (consoleErrors.length > 0) {
  104 |     console.log('Console errors detected:', consoleErrors);
  105 |   }
  106 | });
  107 | 
```