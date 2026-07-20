/* atom55 整数溢出类型 — 分步动画
 * 叙事线：整数环面/wrap-around → 无符号回绕 → 有符号溢出/符号比较陷阱 → 截断 → 后果与检查
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 位格子通用样式 */
const BIT_CSS = `
.bits { display:flex; gap:4px; font-family:monospace; }
.bit { width:34px; height:34px; display:flex; align-items:center; justify-content:center; border:1px solid ${C.border}; border-radius:6px; background:${C.panel}; color:${C.cyan}; font-size:14px; font-weight:700; }
.bit.on { background:#00E5FF22; border-color:${C.cyan}88; }
.bit.hot { background:#FF525222; border-color:${C.red}; color:${C.red}; }
.bit.dim { color:${C.dim}; background:transparent; border-style:dashed; }
.hi { color:${C.dim}; font-size:10px; }
.eq { font-family:monospace; font-size:14px; color:${C.text}; display:flex; align-items:center; gap:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "整数是环面：到头就回卷",
    description:
      "计算机整数是定长的位向量，不是数学整数。8 位无符号数只有 0~255 共 256 个值，像钟表一样围成环：255 再加 1 不是 256，而是绕回 0。这个 wrap-around 行为是所有整数溢出问题的物理基础——运算在环面上进行，而程序员的假设在数轴上。",
    html: scene(
      BIT_CSS +
      `
.ring { position:relative; width:220px; height:220px; }
.rnum { position:absolute; width:44px; height:26px; display:flex; align-items:center; justify-content:center; font-family:monospace; font-size:12px; color:${C.text}; background:${C.panel}; border:1px solid ${C.border}; border-radius:6px; }
.rnum.max { border-color:${C.amber}; color:${C.amber}; }
.rnum.zero { border-color:${C.green}; color:${C.green}; }
`,
      `
<div class="stitle">uint8 的世界是一只钟：255 → 0</div>
<div class="row" style="gap:60px; align-items:center;">
  <div class="ring">
    <div class="rnum zero" style="top:0; left:88px;">0</div>
    <div class="rnum" style="top:52px; left:166px;">64</div>
    <div class="rnum" style="top:97px; left:88px;">128</div>
    <div class="rnum" style="top:52px; left:10px;">192</div>
    <div class="rnum max" style="top:20px; left:20px;">255</div>
    <div style="position:absolute; top:-16px; left:64px; color:${C.red}; font-size:11px; white-space:nowrap; animation:kpulse 1.3s ease-in-out infinite;">+1 ↗ 回卷</div>
  </div>
  <div class="col" style="gap:12px; align-items:center;">
    <div class="eq"><span style="color:${C.amber};">255</span> + <span>1</span> = <span style="color:${C.red}; font-size:18px; font-weight:700;">0</span></div>
    <div class="bits">
      <div class="bit on">1</div><div class="bit on">1</div><div class="bit on">1</div><div class="bit on">1</div>
      <div class="bit on">1</div><div class="bit on">1</div><div class="bit on">1</div><div class="bit on">1</div>
      <span style="color:${C.dim}; align-self:center;">+1 →</span>
      <div class="bit">0</div><div class="bit">0</div><div class="bit">0</div><div class="bit">0</div>
      <div class="bit">0</div><div class="bit">0</div><div class="bit">0</div><div class="bit">0</div>
    </div>
    <div class="hi">进位被丢弃：第 9 位没有地方放</div>
  </div>
</div>`,
    ),
  },
  {
    title: "无符号回绕：乘法和加法的陷阱",
    description:
      "无符号溢出是定义良好但极其危险的行为。经典场景是分配内存前的长度计算：size = count × item_size。若 count 足够大，乘法回绕出一个小值，malloc 只分到一小块内存，随后的 memcpy 却按原始 count 拷贝——整数回绕直接转化为堆溢出。",
    html: scene(
      BIT_CSS +
      `
.code { font-family:monospace; font-size:12px; line-height:1.9; }
.bad { color:${C.red}; background:#FF525214; padding:0 6px; border-radius:4px; }
`,
      `
<div class="stitle mono">malloc(n * 32) —— n 取 0x8000001 时</div>
<div class="row" style="gap:36px; align-items:flex-start;">
  <div class="panel code">
    <div>size_t n = 0x8000001;</div>
    <div>size = n * 32;  <span class="bad">// = 0x20（回绕！）</span></div>
    <div>buf = malloc(size); <span class="hi">// 只分到 32 字节</span></div>
    <div>for (i=0; i&lt;n; i++) buf[i]=… <span class="bad">// 写入 0x8000001 次！</span></div>
  </div>
  <div class="col" style="gap:10px; max-width:240px;">
    <div class="eq" style="font-size:12px;">0x8000001 × 0x20 = <span style="color:${C.dim};">0x1_00000020</span></div>
    <div class="eq" style="font-size:12px;">截断为 32 位 → <span style="color:${C.red}; font-weight:700;">0x20</span></div>
    <div class="ssub" style="text-align:left;">分配看"回绕后"的小值，拷贝看"原始"的大值 —— 两个视角的错位就是漏洞</div>
  </div>
</div>`,
    ),
  },
  {
    title: "有符号溢出与符号比较陷阱",
    description:
      "有符号溢出在 C 里是未定义行为，编译器甚至会据此「优化」掉你的溢出检查。更常见的是符号错误：有符号 int 和无符号 size_t 比较时，int 会被悄悄转成无符号——-1 瞬间变成 0xFFFFFFFF，长度检查形同虚设。",
    html: scene(
      BIT_CSS +
      `
.code { font-family:monospace; font-size:12px; line-height:1.9; }
.bad { color:${C.red}; background:#FF525214; padding:0 6px; border-radius:4px; }
.vs { display:flex; align-items:center; gap:12px; font-family:monospace; font-size:13px; }
`,
      `
<div class="stitle mono">if (len &lt; sizeof(buf)) <span style="color:${C.dim}; font-size:12px;">// len 是 int，sizeof 是 size_t</span></div>
<div class="row" style="gap:36px; align-items:center;">
  <div class="col" style="gap:12px;">
    <div class="vs">
      <div class="bits"><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div></div>
      <span style="color:${C.red};">len = -1</span>
    </div>
    <div style="color:${C.dim}; font-size:18px; text-align:center;">↓ 与 size_t 比较时隐式转无符号</div>
    <div class="vs">
      <div class="bits"><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div><div class="bit hot">1</div></div>
      <span style="color:${C.amber};">(size_t)len = 0xFFFFFFFF</span>
    </div>
  </div>
  <div class="panel code">
    <div>int len = read_len();  <span class="bad">// 攻击者给 -1</span></div>
    <div>if (len &lt; 64)       <span class="bad">// 42亿 &lt; 64？通过检查！</span></div>
    <div>&nbsp;&nbsp;memcpy(buf, src, len); <span class="bad">// 巨大拷贝 → 溢出</span></div>
  </div>
</div>`,
    ),
  },
  {
    title: "截断：大类型塞进小类型",
    description:
      "把 int 赋给 short、把 64 位指针差值塞进 32 位变量时，高位被直接砍掉。截断常被忽略是因为赋值语句看起来「合法」：len16 = len32 不报错，但 0x00010001 变成 0x0001——安全检查按 1 字节通过，实际数据却有 65537 字节。",
    html: scene(
      BIT_CSS +
      `
.code { font-family:monospace; font-size:12px; line-height:1.9; }
.bad { color:${C.red}; background:#FF525214; padding:0 6px; border-radius:4px; }
.cut { position:relative; }
.cut::after { content:"✂ 砍掉"; position:absolute; left:-4px; top:-18px; font-size:10px; color:${C.red}; }
`,
      `
<div class="stitle mono">uint16_t len = pkt_len; <span style="color:${C.dim}; font-size:12px;">// pkt_len = 0x00010001</span></div>
<div class="row" style="gap:36px; align-items:center;">
  <div class="col" style="gap:12px; align-items:center;">
    <div class="bits">
      <div class="bit cut">0</div><div class="bit">0</div><div class="bit">0</div><div class="bit">1</div>
      <div class="bit on">0</div><div class="bit on">0</div><div class="bit on">0</div><div class="bit on">1</div>
    </div>
    <div class="hi">uint32：0x00010001（65537 字节）</div>
    <div style="color:${C.dim};">↓ 赋给 uint16_t</div>
    <div class="bits">
      <div class="bit dim">✕</div><div class="bit dim">✕</div><div class="bit dim">✕</div><div class="bit dim">✕</div>
      <div class="bit on">0</div><div class="bit on">0</div><div class="bit on">0</div><div class="bit on">1</div>
    </div>
    <div style="font-family:monospace; color:${C.red}; font-weight:700;">uint16：0x0001（只剩 1 字节）</div>
  </div>
  <div class="panel code">
    <div>if (len &lt; 16) {      <span class="bad">// len=1，通过</span></div>
    <div>&nbsp;&nbsp;memcpy(buf, pkt, pkt_len); <span class="bad">// 65537 字节涌入！</span></div>
    <div>}</div>
  </div>
</div>`,
    ),
  },
  {
    title: "后果与检查：在运算前拦住溢出",
    description:
      "三类整数问题殊途同归：最终都变成一个「比预期小的值」被用于分配或检查，随后大量数据越界写入。防护要落在运算发生之前：用编译器内建函数做带检查的四则运算，分配前校验乘法，比较前统一符号与宽度， sanitizers 在调试期把每一次溢出变成崩溃。",
    html: scene(
      `
.sum { display:flex; gap:10px; font-family:monospace; font-size:11px; }
.sum .sc { padding:8px 12px; border-radius:8px; border:1px solid ${C.red}55; background:#FF525210; color:${C.red}; }
.sum .arr { color:${C.dim}; align-self:center; }
.def { display:flex; gap:12px; }
.dcard { width:185px; border:1px solid ${C.green}55; background:#00C9A710; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:12px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.55; }
.dcard .mono { color:${C.text}; font-size:10px; }
`,
      `
<div class="stitle">三条歧路，同一个出口：缓冲区溢出</div>
<div class="sum">
  <span class="sc">回绕 n×size→小</span><span class="arr">→</span>
  <span class="sc">符号错 -1→巨大</span><span class="arr">→</span>
  <span class="sc">截断 65537→1</span><span class="arr">→</span>
  <span class="sc" style="background:${C.red}; color:#fff;">分配过小 / 检查绕过 → 溢出</span>
</div>
<div class="def">
  <div class="dcard"><h5>带检查的运算</h5><p>用编译器内建函数，溢出时返回 false 而不是悄悄回绕</p><div class="mono">__builtin_mul_overflow(a,b,&amp;r)</div></div>
  <div class="dcard"><h5>分配前校验</h5><p>malloc 之前先确认 count ≤ SIZE_MAX/item_size，乘法回绕无处藏身</p><div class="mono">if (n &gt; SIZE_MAX/32) abort();</div></div>
  <div class="dcard"><h5>统一类型比较</h5><p>有符号与无符号不直接比较；先检查 len &lt; 0，再统一成 size_t</p><div class="mono">if (len&lt;0 || (size_t)len&gt;max)</div></div>
  <div class="dcard"><h5>Sanitizer 兜底</h5><p>UBSan 抓住有符号溢出与截断，调试期即崩溃定位</p><div class="mono">-fsanitize=undefined,integer</div></div>
</div>`,
    ),
  },
];

export const integerOverflowAnim = pack({
  title: "整数溢出类型 — 回绕、符号错误与截断",
  autoPlay: true,
  steps,
});
