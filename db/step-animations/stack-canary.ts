/* atom71 Stack Canary — 分步动画
 * 叙事线：编译器插入哨兵 → 正常返回校验通过 → 溢出覆写 canary → 校验失败终止 → 局限与绕过
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 栈帧样式：buffer → canary → saved EBP → ret */
const MEM_CSS = `
.mem { display:flex; flex-direction:column; width:400px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.mrow { display:flex; align-items:center; height:34px; border-bottom:1px solid #16263f; position:relative; }
.mrow:last-child { border-bottom:none; }
.addr { width:92px; font-size:10px; color:${C.dim}; text-align:right; padding-right:10px; font-family:monospace; flex-shrink:0; }
.cell { flex:1; height:100%; display:flex; align-items:center; padding:0 12px; font-size:12px; font-family:monospace; }
.r-ret { background:#FF525212; } .r-ret .cell { color:${C.red}; }
.r-ebp { background:#FFB30012; } .r-ebp .cell { color:${C.amber}; }
.r-buf { background:#4A9EFF10; } .r-buf .cell { color:${C.blue}; }
.r-canary { background:#00C9A714; } .r-canary .cell { color:${C.green}; }
.cval { background:${C.green}30; color:#062a24; font-weight:700; border-radius:4px; padding:2px 8px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "编译器插入哨兵值",
    description:
      "开启 -fstack-protector 后，编译器在函数序言（prologue）里从 TLS 取出一个每次进程启动时随机生成的 canary 值，压在 buffer 与 saved EBP 之间。它像一个「压敏报警器」：想覆盖返回地址，必先踩过它。",
    html: scene(
      MEM_CSS +
      `
.note { font-size:10px; color:${C.dim}; }
`,
      `
<div class="stitle">函数序言：canary 落位</div>
<div class="row" style="gap:36px; align-items:flex-start;">
  <div class="mem">
    <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell">返回地址</div></div>
    <div class="mrow r-ebp"><span class="addr">0x7FFF0F28</span><div class="cell">saved EBP</div></div>
    <div class="mrow r-canary"><span class="addr">0x7FFF0F20</span><div class="cell"><span class="cval anim-slide">canary = 0x9f3a7c00</span></div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell">buffer[32..47]</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F00</span><div class="cell">buffer[16..31]</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell">buffer[0..15]</div></div>
  </div>
  <div class="col" style="max-width:220px; gap:12px; padding-top:4px;">
    <div class="panel mono" style="font-size:11px; line-height:1.8; color:${C.text};">
      <span style="color:${C.dim};">; 编译器生成的序言</span><br/>
      mov rax, fs:[0x28]<br/>
      mov [rbp-8], rax
    </div>
    <div class="note">canary 存在 TLS（fs:[0x28]）中，<br/>进程每次启动随机生成，<br/>攻击者无法预知</div>
  </div>
</div>`,
    ),
  },
  {
    title: "正常返回：校验通过",
    description:
      "函数尾声（epilogue）在 ret 之前多了一段校验：把栈上的 canary 与 TLS 里的原值比较。输入没有越界时两者相等，校验通过，程序正常返回——多花的代价只是两条指令。",
    html: scene(
      MEM_CSS +
      `
.pass { border:1px solid ${C.green}; background:#00C9A718; border-radius:10px; padding:10px 20px; text-align:center; }
.pass .mark { font-size:26px; color:${C.green}; }
`,
      `
<div class="stitle">输入合规 → 哨兵完好</div>
<div class="row" style="gap:36px; align-items:center;">
  <div class="mem">
    <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell">返回地址 ✓</div></div>
    <div class="mrow r-ebp"><span class="addr">0x7FFF0F28</span><div class="cell">saved EBP ✓</div></div>
    <div class="mrow r-canary"><span class="addr">0x7FFF0F20</span><div class="cell"><span class="cval">canary = 0x9f3a7c00</span></div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell">"Hello, world"\\0</div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell">（输入在边界内）</div></div>
  </div>
  <div class="col" style="align-items:center; gap:10px;">
    <div class="panel mono" style="font-size:11px; line-height:1.8; color:${C.text}; text-align:left;">
      <span style="color:${C.dim};">; 尾声校验</span><br/>
      cmp [rbp-8], fs:[0x28]<br/>
      jne __stack_chk_fail
    </div>
    <div class="pass"><div class="mark">✓</div><div class="mono" style="font-size:12px; color:${C.green};">0x9f3a7c00 == 0x9f3a7c00</div></div>
    <div class="ssub" style="text-align:center;">校验通过，正常 ret</div>
  </div>
</div>`,
    ),
  },
  {
    title: "溢出：哨兵被踩坏",
    description:
      "同样的溢出输入，这次在冲到返回地址之前，先把 canary 覆盖成了攻击者数据的一部分。栈上的 canary 已经不再是 TLS 里的那个随机值——「压敏报警器」被触发只是时间问题。",
    html: scene(
      MEM_CSS +
      `
.cbad { background:${C.red}40; color:#fff; font-weight:700; border-radius:4px; padding:2px 8px; }
.mrow.danger { animation:kblink 1s ease-in-out infinite; color:${C.red}; }
`,
      `
<div class="stitle">溢出覆写：canary 第一个倒下</div>
<div class="mem">
  <div class="mrow r-ret danger"><span class="addr">0x7FFF0F30</span><div class="cell"><span class="cbad">0xDEADBEEF（被篡改）</span></div></div>
  <div class="mrow r-ebp danger"><span class="addr">0x7FFF0F28</span><div class="cell"><span class="cbad">AAAA</span></div></div>
  <div class="mrow r-canary danger"><span class="addr">0x7FFF0F20</span><div class="cell"><span class="cbad">AAAA ← 哨兵被踩坏！</span></div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0F10</span><div class="cell">A A A A …（满）</div></div>
  <div class="mrow r-buf"><span class="addr">0x7FFF0EF0</span><div class="cell">A A A A …（起点）</div></div>
</div>
<div class="ssub"><span style="color:${C.red};">栈上 canary = "AAAA"</span>，而 TLS 原值仍是 <span class="mono" style="color:${C.green};">0x9f3a7c00</span> —— 两者必然不相等</div>`,
    ),
  },
  {
    title: "校验失败：终止而非被劫持",
    description:
      "尾声的 cmp/jne 发现不一致，立即跳入 __stack_chk_fail：打印 \"*** stack smashing detected ***\" 并调用 abort()。攻击者精心布置的返回地址根本没有机会被执行——程序宁可自杀，也不交出控制权。",
    html: scene(
      MEM_CSS +
      `
.fail { border:1px solid ${C.red}; background:#FF525215; border-radius:10px; padding:12px 22px; text-align:center; }
.fail .mark { font-size:28px; color:${C.red}; animation:kpulse 1.2s ease-in-out infinite; }
.blocked { color:${C.red}; font-size:22px; }
`,
      `
<div class="stitle mono">jne __stack_chk_fail</div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="col" style="align-items:center; gap:8px;">
    <div class="panel mono" style="font-size:12px; color:${C.text}; text-align:center;">
      栈上: <span style="color:${C.red};">0x41414141</span><br/>
      TLS:&nbsp; <span style="color:${C.green};">0x9f3a7c00</span>
    </div>
    <div class="blocked">✗ 不相等</div>
  </div>
  <div style="font-size:24px; color:${C.amber};">→</div>
  <div class="col" style="align-items:center; gap:10px;">
    <div class="fail">
      <div class="mark">⛔</div>
      <div class="mono" style="font-size:13px; color:${C.red}; font-weight:700;">__stack_chk_fail()</div>
      <div class="mono" style="font-size:11px; color:${C.dim}; margin-top:6px;">*** stack smashing detected ***<br/>abort()</div>
    </div>
    <div class="ssub" style="text-align:center;">进程立即终止<br/><span class="mono">0xDEADBEEF</span> 永远不会被执行</div>
  </div>
</div>`,
    ),
  },
  {
    title: "局限：泄露之后不再可靠",
    description:
      "Canary 的安全性完全建立在「值不可知」上。一旦程序另有格式化字符串、越界读等信息泄露漏洞，攻击者可以先读出 canary，再在溢出时原样写回，校验形同虚设。所以 Canary 只是纵深防御的一环，必须与 NX、ASLR 配合使用。",
    html: scene(
      `
.flow { display:flex; align-items:center; gap:10px; font-family:monospace; font-size:12px; flex-wrap:wrap; justify-content:center; }
.fnode { padding:8px 14px; border-radius:8px; border:1px solid ${C.border}; background:${C.panel}; color:${C.text}; }
.fnode.leak { border-color:${C.amber}; color:${C.amber}; background:#FFB30012; }
.fnode.bad { border-color:${C.red}; color:${C.red}; background:#FF525212; }
.farr { color:${C.dim}; }
.def { display:flex; gap:14px; }
.dcard { width:170px; border:1px solid ${C.border}; background:${C.panel}; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:13px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.55; }
`,
      `
<div class="stitle">先泄露，再原样写回</div>
<div class="flow">
  <span class="fnode leak">① 格式化字符串漏洞<br/>读出 canary</span><span class="farr">→</span>
  <span class="fnode leak">② 溢出 payload 中<br/>嵌入真实 canary</span><span class="farr">→</span>
  <span class="fnode">③ 校验通过 ✓</span><span class="farr">→</span>
  <span class="fnode bad">④ 返回地址照常<br/>被劫持</span>
</div>
<div class="def">
  <div class="dcard"><h5>Stack Canary</h5><p>防「盲写」：不知道哨兵值的溢出会被拦下</p></div>
  <div class="dcard"><h5>+ NX/DEP</h5><p>即使绕过 canary，栈上数据也无法执行</p></div>
  <div class="dcard"><h5>+ ASLR</h5><p>即使能执行，攻击者也猜不到跳去哪</p></div>
</div>
<div class="ssub">单一机制都有短板，组合起来才构成防御纵深（原子 #72、#73）</div>`,
    ),
  },
];

export const stackCanaryAnim = pack({
  title: "Stack Canary — 栈上的「压敏报警器」",
  autoPlay: true,
  steps,
});
