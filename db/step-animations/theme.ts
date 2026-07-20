/* 分步动画共享视觉规范
 * ─────────────────────────────────────────────────────────────
 * 每个原子的动画是 StepAnimationData JSON：
 *   { title: string, autoPlay: true, steps: [{ title, description, html }] }
 *
 * - steps 4~6 个，按"是什么 → 正常情况 → 关键机制 → 异常/攻击 → 后果或防御"叙事
 * - 每步 html 用 scene() 包裹：scene(本步专属CSS, 场景HTML)
 * - 视觉语言统一：深色底 #0a1628，面板 #111a2a，描边 #1E3A5F
 *   语义色：cyan=数据/正常流  amber=警告/指针  red=危险/被篡改  green=安全/防御  purple=元信息
 * - 代码/地址/寄存器一律等宽字体；动效用 CSS keyframes（pulse/fill/flow），不用 JS
 * - 场景要"象形"：栈就画内存格子、堆就画 chunk 链表、协议就画双方时序，
 *   避免大段文字；文字说明放 step.description，场景里只留关键标注
 */

export interface StepScene {
  title: string;
  description: string;
  html: string;
}

export interface StepAnimationData {
  title: string;
  autoPlay?: boolean;
  steps: StepScene[];
}

/** 语义色板，场景内联样式直接用 */
export const C = {
  bg: "#0a1628",
  panel: "#111a2a",
  border: "#1E3A5F",
  text: "#E0E8F0",
  dim: "#7A8BA5",
  cyan: "#00E5FF",
  blue: "#4A9EFF",
  red: "#FF5252",
  amber: "#FFB300",
  green: "#00C9A7",
  purple: "#a855f7",
} as const;

/** 所有场景共享的基础样式 */
const BASE_CSS = `
.scene { width:100%; height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; padding:20px; }
.stitle { font-size:17px; font-weight:700; color:${C.text}; letter-spacing:0.5px; }
.ssub { font-size:12px; color:${C.dim}; text-align:center; max-width:560px; line-height:1.6; }
.panel { background:${C.panel}; border:1px solid ${C.border}; border-radius:12px; padding:14px 18px; }
.mono { font-family:'Consolas','JetBrains Mono',monospace; }
.row { display:flex; align-items:center; gap:10px; }
.col { display:flex; flex-direction:column; gap:8px; }
.tag { font-size:10px; padding:2px 8px; border-radius:99px; border:1px solid currentColor; letter-spacing:0.5px; }
@keyframes kpulse { 0%,100%{opacity:1;} 50%{opacity:0.45;} }
@keyframes kflow { 0%{opacity:0; transform:translateY(-6px);} 30%{opacity:1;} 100%{opacity:1; transform:translateY(14px);} }
@keyframes kslide { from{transform:translateX(-8px);opacity:0;} to{transform:none;opacity:1;} }
@keyframes kblink { 0%,100%{box-shadow:0 0 0 0 transparent;} 50%{box-shadow:0 0 12px 2px currentColor;} }
.anim-pulse { animation:kpulse 1.4s ease-in-out infinite; }
.anim-slide { animation:kslide 0.5s ease both; }
`;

/** 包裹一步的场景内容，返回可注入播放器 iframe 的 HTML 片段 */
export function scene(css: string, body: string): string {
  return `<style>${BASE_CSS}${css}</style><div class="scene">${body}</div>`;
}

/** 序列化为可存入 knowledge_atoms.animation_html 的字符串 */
export function pack(data: StepAnimationData): string {
  return JSON.stringify(data);
}
