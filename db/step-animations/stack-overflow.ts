/* atom45 栈溢出原理 — 分步动画（示范样本，质量基准）
 * 叙事线：栈帧布局 → 正常写入 → 溢出越界 → 劫持控制流 → 后果与防御
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 内存格子通用样式 */
const MEM_CSS = `
.mem { display:flex; flex-direction:column; width:360px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.mrow { display:flex; align-items:center; height:34px; border-bottom:1px solid #16263f; position:relative; }
.mrow:last-child { border-bottom:none; }
.addr { width:86px; font-size:10px; color:${C.dim}; text-align:right; padding-right:10px; font-family:monospace; flex-shrink:0; }
.cell { flex:1; height:100%; display:flex; align-items:center; padding:0 12px; font-size:12px; font-family:monospace; }
.r-ret { background:#FF525212; } .r-ret .cell { color:${C.red}; }
.r-ebp { background:#FFB30012; } .r-ebp .cell { color:${C.amber}; }
.r-buf { background:#00E5FF10; } .r-buf .cell { color:${C.cyan}; }
.r-var { background:#4A9EFF10; } .r-var .cell { color:${C.blue}; }
.ptr { position:absolute; right:-86px; font-size:11px; font-family:monospace; display:flex; align-items:center; gap:4px; }
.hi { color:${C.dim}; font-size:10px; }
`;

/* 指针列（EBP/ESP 标注） */
const PTRS = `
<div class="ptr" style="top:34px; color:${C.amber};">← EBP</div>
<div class="ptr" style="bottom:34px; color:${C.cyan};">← ESP</div>
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "函数栈帧的布局",
    description:
      "函数调用时，栈上依次压入返回地址、旧的 EBP，然后为局部变量分配空间。栈向低地址生长：buffer 在高处，返回地址在更高处——这是溢出能覆盖返回地址的结构前提。",
    html: scene(
      MEM_CSS,
      `
<div class="stitle">函数栈帧：一次调用的内存地图</div>
<div class="row" style="align-items:flex-start; gap:96px;">
  <div style="position:relative;">
    ${PTRS}
    <div class="mem">
    <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell">返回地址（caller 的下一条指令）</div></div>
    <div class="mrow r-ebp"><span class="addr">0x7FFF0F28</span><div class="cell">saved EBP（旧栈帧基址）</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F20</span><div class="cell">buffer[48..63]</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell">buffer[32..47]</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F00</span><div class="cell">buffer[16..31]</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell">buffer[0..15]</div></div>
    <div class="mrow r-var"><span class="addr">0x7FFF0EE0</span><div class="cell">其他局部变量</div></div>
    </div>
  </div>
  <div class="col" style="max-width:210px; gap:12px; padding-top:6px;">
    <div class="row"><span class="tag" style="color:${C.red};">返回地址</span><span class="hi">函数结束后 CPU 跳回这里</span></div>
    <div class="row"><span class="tag" style="color:${C.amber};">saved EBP</span><span class="hi">恢复上一层的栈帧</span></div>
    <div class="row"><span class="tag" style="color:${C.cyan};">buffer 64B</span><span class="hi">用户输入要写入的地方</span></div>
    <div class="ssub" style="text-align:left;">地址向下减小，栈向低地址生长 ↓</div>
  </div>
</div>`,
    ),
  },
  {
    title: "正常输入：刚好放下",
    description:
      "输入 4 字节 \"ABCD\"，strcpy 从 buffer[0] 开始写入并以 \\0 结尾。数据完全落在 buffer 边界内，返回地址完好，函数能正常返回。",
    html: scene(
      MEM_CSS +
      `
.fillc { background:${C.cyan}33; color:#06202a; font-weight:700; animation:kslide 0.4s ease both; }
.ok { color:${C.green}; border-color:${C.green}; }
`,
      `
<div class="stitle">正常输入 <span class="mono" style="color:${C.cyan};">"ABCD"</span>（4 字节 ≤ 64 字节）</div>
<div class="mem">
  <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell ok" style="border:1px solid; margin:4px; border-radius:6px; padding-left:8px;">返回地址 ✓ 完好</div></div>
  <div class="mrow r-ebp"><span class="addr">0x7FFF0F28</span><div class="cell">saved EBP</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F20</span><div class="cell hi">buffer[48..63] 空闲</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell hi">buffer[32..47] 空闲</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F00</span><div class="cell hi">buffer[16..31] 空闲</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell"><span class="fillc" style="padding:2px 10px; border-radius:4px;">A B C D \0</span></div></div>
</div>
<div class="ssub">写入从 buffer[0] 向高地址推进，停在边界内 —— 一切正常</div>`,
    ),
  },
  {
    title: "溢出：输入越过边界",
    description:
      "strcpy 不检查长度。输入 80 字节时，数据先填满 64 字节 buffer，继续向高地址冲掉 saved EBP，最后覆盖返回地址。返回地址一旦被改成攻击者指定的值，函数返回时就会跳到那里。",
    html: scene(
      MEM_CSS +
      `
.overrun { background:${C.red}40; color:#fff; font-weight:700; }
.mrow.danger { animation:kblink 1s ease-in-out infinite; color:${C.red}; }
.fillnote { color:${C.red}; font-size:11px; }
`,
      `
<div class="stitle">恶意输入 <span class="mono" style="color:${C.red};">"A"×72 + 新地址</span>（80 字节 &gt; 64 字节）</div>
<div class="mem">
  <div class="mrow r-ret danger"><span class="addr">0x7FFF0F30</span><div class="cell overrun" style="margin:4px; border-radius:6px; padding-left:8px;">0xDEADBEEF ← 返回地址被篡改！</div></div>
  <div class="mrow r-ebp danger"><span class="addr">0x7FFF0F28</span><div class="cell overrun" style="margin:4px; border-radius:6px; padding-left:8px;">AAAA ← saved EBP 被覆盖</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F20</span><div class="cell">A A A A …（满）</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell">A A A A …（满）</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F00</span><div class="cell">A A A A …（满）</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell">A A A A …（起点）</div></div>
</div>
<div class="ssub"><span class="fillnote">▲ 写入没有停在 buffer 边界</span>，多出的 16 字节一路冲掉 EBP 和返回地址</div>`,
    ),
  },
  {
    title: "ret 指令：控制流被劫持",
    description:
      "函数结束执行 ret，CPU 无条件从栈顶取出\"返回地址\"放进 RIP。它不会检查这个地址是不是原来的 caller——被篡改的 0xDEADBEEF 就这样接管了指令指针。",
    html: scene(
      MEM_CSS +
      `
.rip { border:1px solid ${C.red}; background:#FF525218; border-radius:10px; padding:10px 22px; text-align:center; }
.rip .v { font-size:20px; color:${C.red}; font-weight:700; font-family:monospace; animation:kpulse 1.2s ease-in-out infinite; }
.hijack { color:${C.red}; font-size:24px; animation:kflow 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle mono">ret：RIP ← *(ESP)</div>
<div class="row" style="gap:36px;">
  <div class="mem" style="width:300px;">
    <div class="mrow r-ret danger"><span class="addr">ESP→</span><div class="cell overrun" style="margin:4px; border-radius:6px; padding-left:8px;">0xDEADBEEF</div></div>
    <div class="mrow r-ebp"><span class="addr">0x7FFF0F28</span><div class="cell">AAAA</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F20</span><div class="cell">A A A A …</div></div>
  </div>
  <div class="hijack">⟶</div>
  <div class="col" style="align-items:center; gap:10px;">
    <div class="rip">
      <div class="hi">指令指针</div>
      <div class="v">RIP = 0xDEADBEEF</div>
    </div>
    <div class="ssub">CPU 下一步执行的地址<br/>已由攻击者决定</div>
  </div>
</div>`,
    ),
  },
  {
    title: "后果与防线",
    description:
      "控制 RIP 后，攻击者通常跳向注入的 shellcode 或复用现有代码（ret2libc / ROP）拿到 shell。针对这条链路，三道防线分别卡在不同环节：Canary 在覆盖前报警，NX 让栈不可执行，ASLR 让地址猜不中。",
    html: scene(
      `
.chain { display:flex; align-items:center; gap:10px; font-family:monospace; font-size:12px; }
.chain .node { padding:8px 14px; border-radius:8px; border:1px solid ${C.border}; background:${C.panel}; color:${C.text}; }
.chain .node.bad { border-color:${C.red}; color:${C.red}; background:#FF525212; }
.chain .arr { color:${C.dim}; }
.def { display:flex; gap:14px; }
.dcard { width:170px; border:1px solid ${C.green}55; background:#00C9A710; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:13px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.55; }
`,
      `
<div class="stitle">拿到 RIP 之后，与如何拦住它</div>
<div class="chain">
  <span class="node bad">RIP 0xDEADBEEF</span><span class="arr">→</span>
  <span class="node bad">shellcode / ret2libc</span><span class="arr">→</span>
  <span class="node bad">system("/bin/sh")</span><span class="arr">→</span>
  <span class="node" style="border-color:${C.red}; color:#fff; background:${C.red};">拿到 Shell</span>
</div>
<div class="def">
  <div class="dcard"><h5>Stack Canary</h5><p>在 buffer 与返回地址之间放随机哨兵值，函数返回前校验，被踩坏立刻终止程序</p></div>
  <div class="dcard"><h5>NX / DEP</h5><p>栈内存标记为不可执行，注入的 shellcode 无法运行，逼迫攻击者走 ROP</p></div>
  <div class="dcard"><h5>ASLR</h5><p>栈/库基址每次启动随机化，攻击者猜不到要跳的地址</p></div>
</div>
<div class="ssub">分别对应知识原子 #71、#72、#73 —— 溢出利用与缓解机制是一体两面</div>`,
    ),
  },
];

export const stackOverflowAnim = pack({
  title: "栈溢出原理 — 从越界写到控制流劫持",
  autoPlay: true,
  steps,
});
