/* atom61 ROP链构造 — 分步动画
 * 叙事线：ret 本质 → gadget 扫描 → 栈上布局 → 链式执行时序 → 对抗思路
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 栈格子通用样式 */
const CHAIN_CSS = `
.mem { display:flex; flex-direction:column; width:320px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; }
.mrow { display:flex; align-items:center; height:32px; border-bottom:1px solid #16263f; font-size:11px; }
.mrow:last-child { border-bottom:none; }
.lab { width:110px; text-align:right; padding-right:10px; color:${C.dim}; font-size:10px; flex-shrink:0; }
.val { flex:1; padding:0 10px; }
.m-pad { background:#4A9EFF0c; } .m-pad .val { color:${C.blue}; }
.m-gad { background:#FF525214; } .m-gad .val { color:${C.red}; }
.m-arg { background:#00E5FF10; } .m-arg .val { color:${C.cyan}; }
.hi { color:${C.dim}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "ret 的本质：一次弹栈跳转",
    description:
      "ret 指令只做一件事：RIP ← *(RSP)，然后 RSP += 8。CPU 完全不关心弹出来的值是不是合法的返回地址。溢出控制栈之后，攻击者把栈铺满地址——每一个 ret 都\"诚实\"地跳向下一个地址，于是栈本身变成了指令流。",
    html: scene(
      CHAIN_CSS +
      `
.rip { border:1px solid ${C.cyan}; background:#00E5FF12; border-radius:10px; padding:8px 18px; text-align:center; font-family:monospace; }
.rip .v { color:${C.cyan}; font-size:15px; font-weight:700; }
.go { color:${C.cyan}; font-size:20px; animation:kflow 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle mono">ret ≡ pop RIP <span class="hi" style="font-size:11px;">（无任何合法性检查）</span></div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="mem" style="width:260px;">
    <div class="mrow m-gad"><span class="lab">RSP →</span><div class="val">0x4012A3 ← 即将弹出</div></div>
    <div class="mrow m-pad"><span class="lab">RSP+8</span><div class="val">…</div></div>
    <div class="mrow m-pad"><span class="lab">RSP+16</span><div class="val">…</div></div>
  </div>
  <div class="go">⟶</div>
  <div class="col" style="gap:8px; align-items:center;">
    <div class="rip"><div class="hi">RIP</div><div class="v">0x4012A3</div></div>
    <div class="hi">RSP 自动 +8，指向下一格</div>
  </div>
</div>
<div class="ssub">栈上的每一格都是一个"跳转票" —— 谁控制栈，谁就编排了 CPU 的行程</div>`,
    ),
  },
  {
    title: "gadget 扫描：在现有代码里找积木",
    description:
      "NX 让注入的代码无法执行，但程序自身和 libc 里有海量已可执行的代码。以 ret（0xC3）结尾的短指令序列就是 gadget：pop rdi; ret 能往寄存器装一个参数。用 ROPgadget/ropper 扫描二进制，把需要的积木一块块收集起来。",
    html: scene(
      CHAIN_CSS +
      `
.glist { display:flex; flex-direction:column; gap:8px; font-family:monospace; font-size:12px; }
.g { display:flex; gap:12px; align-items:center; border:1px solid ${C.border}; border-radius:8px; padding:8px 14px; background:${C.panel}; }
.g .ga { color:${C.purple}; width:90px; }
.g .gi { color:${C.cyan}; }
.g.hot { border-color:${C.red}66; background:#FF52520e; animation:kslide 0.5s ease both; }
.g.hot .gi { color:${C.red}; }
`,
      `
<div class="stitle mono">ROPgadget --binary ./vuln | grep "pop rdi"</div>
<div class="glist">
  <div class="g hot"><span class="ga">0x4012A3</span><span class="gi">pop rdi ; ret</span><span class="hi">← 给第1个参数赋值</span></div>
  <div class="g"><span class="ga">0x4011B0</span><span class="gi">pop rsi ; pop r15 ; ret</span><span class="hi">第2个参数</span></div>
  <div class="g"><span class="ga">0x440E71</span><span class="gi">pop rax ; ret</span><span class="hi">装系统调用号</span></div>
  <div class="g"><span class="ga">0x40184C</span><span class="gi">ret</span><span class="hi">纯跳板（栈对齐用）</span></div>
  <div class="g"><span class="ga">0x402040</span><span class="gi">system@plt</span><span class="hi">现成的目标函数</span></div>
</div>
<div class="ssub">每条 gadget 都是程序自己的字节 —— 没有注入任何代码，NX 无话可说</div>`,
    ),
  },
  {
    title: "链式布局：把 gadget 地址铺在栈上",
    description:
      "构造 payload 就是排一张「节目单」：padding 填满到返回地址，然后交替铺上 gadget 地址和它要 pop 的参数。pop rdi; ret 弹走下一格的参数后，ret 又落到再下一格——地址与参数相间排列，执行顺序完全由栈的布局决定。",
    html: scene(
      CHAIN_CSS,
      `
<div class="stitle">payload = padding + gadget + 参数 + gadget + …</div>
<div class="row" style="gap:44px; align-items:flex-start;">
  <div class="mem">
    <div class="mrow m-pad"><span class="lab">buffer 起点</span><div class="val">"A" × 40（填满 + 踩掉 saved RBP）</div></div>
    <div class="mrow m-gad"><span class="lab">返回地址槽</span><div class="val">0x4012A3 → pop rdi; ret</div></div>
    <div class="mrow m-arg"><span class="lab">+8</span><div class="val">"/bin/sh" 的地址 ← 被 pop 进 rdi</div></div>
    <div class="mrow m-gad"><span class="lab">+16</span><div class="val">0x40184C → ret（对齐栈）</div></div>
    <div class="mrow m-gad"><span class="lab">+24</span><div class="val">system@plt</div></div>
  </div>
  <div class="col" style="max-width:220px; gap:10px; padding-top:6px;">
    <div class="row"><span class="tag" style="color:${C.blue};">padding</span><span class="hi">定位到返回地址</span></div>
    <div class="row"><span class="tag" style="color:${C.red};">gadget 地址</span><span class="hi">每次 ret 的下一站</span></div>
    <div class="row"><span class="tag" style="color:${C.cyan};">参数</span><span class="hi">被 pop 弹进寄存器</span></div>
    <div class="ssub" style="text-align:left;">栈 = 程序；RSP = 指令指针。攻击者是编剧，ret 是翻页的手</div>
  </div>
</div>`,
    ),
  },
  {
    title: "链式执行：CPU 沿栈逐格弹跳",
    description:
      "执行时序像弹球：ret 弹到 pop rdi; ret → rdi 装入 \"/bin/sh\" → 下一个 ret 弹到对齐跳板 → 再弹进 system@plt。每一步 RSP 顺栈下移，RIP 在 gadgets 之间跳跃。三跳之后，system(\"/bin/sh\") 以原进程权限执行。",
    html: scene(
      CHAIN_CSS +
      `
.bounce { animation:kblink 1s ease-in-out infinite; color:${C.red}; }
.tl { display:flex; align-items:center; gap:6px; font-family:monospace; font-size:11px; flex-wrap:wrap; justify-content:center; max-width:700px; }
.tl .t { padding:6px 10px; border-radius:7px; border:1px solid ${C.border}; background:${C.panel}; color:${C.text}; }
.tl .t.g1 { border-color:${C.red}66; color:${C.red}; }
.tl .t.g2 { border-color:${C.cyan}66; color:${C.cyan}; }
.tl .t.g3 { border-color:${C.purple}66; color:${C.purple}; }
.tl .t.win { background:${C.red}; color:#fff; border-color:${C.red}; }
.tl .a { color:${C.dim}; }
`,
      `
<div class="stitle">执行时序：三跳到 shell</div>
<div class="tl">
  <span class="t g1 bounce">① ret → 0x4012A3</span><span class="a">→</span>
  <span class="t g1">pop rdi（rdi="/bin/sh"）</span><span class="a">→</span>
  <span class="t g2">② ret → 0x40184C（对齐）</span><span class="a">→</span>
  <span class="t g3">③ ret → system@plt</span><span class="a">→</span>
  <span class="t win">system("/bin/sh") ✓</span>
</div>
<div class="row" style="gap:40px; align-items:center;">
  <div class="mem" style="width:280px;">
    <div class="mrow m-gad"><span class="lab">RSP 曾指</span><div class="val" style="color:${C.dim};">0x4012A3（已执行）</div></div>
    <div class="mrow m-arg"><span class="lab">RSP 曾指</span><div class="val" style="color:${C.dim};">"/bin/sh"（已弹出）</div></div>
    <div class="mrow m-gad bounce"><span class="lab">RSP →</span><div class="val">0x40184C（当前）</div></div>
    <div class="mrow m-gad"><span class="lab">下一格</span><div class="val">system@plt（候场）</div></div>
  </div>
  <div class="panel mono" style="font-size:12px; line-height:2;">
    <div>rdi = <span style="color:${C.cyan};">addr("/bin/sh")</span></div>
    <div>rsp = <span style="color:${C.amber};">逐格下移 ↓</span></div>
    <div>rip = <span style="color:${C.red};">gadget 间跳跃 ↯</span></div>
  </div>
</div>`,
    ),
  },
  {
    title: "对抗：让链排不起来、跳不下去",
    description:
      "ROP 依赖三个前提：知道 gadget 地址、能精确铺满栈、返回地址处的跳转可信。现代缓解分别拆这三个前提：ASLR 让地址每次不同，栈金丝雀在覆盖返回地址前报警，shadow stack 用硬件备份返回地址让篡改立即暴露，CFI 限制 ret 只能落在合法位置。",
    html: scene(
      `
.def { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:660px; }
.dcard { border:1px solid ${C.green}55; background:#00C9A710; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:13px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.6; }
.dcard .mono { color:${C.text}; font-size:10px; }
`,
      `
<div class="stitle">拆掉 ROP 的三根支柱</div>
<div class="def">
  <div class="dcard"><h5>ASLR / PIE</h5><p>libc 与二进制基址随机化，gadget 地址猜不中 —— 需先信息泄露（格式化字符串、堆读）配合</p><div class="mono">随机基址 → 泄露 → 再构造</div></div>
  <div class="dcard"><h5>Stack Canary</h5><p>返回地址前的哨兵值被 padding 踩坏即终止，溢出在第一步就被发现</p><div class="mono">__stack_chk_fail</div></div>
  <div class="dcard"><h5>Shadow Stack（CET）</h5><p>CPU 在硬件影子栈里备份返回地址，ret 时比对，栈上的假地址当场露馅</p><div class="mono">Intel CET / ARM Pointer Auth</div></div>
  <div class="dcard"><h5>CFI</h5><p>编译器限定 ret/间接跳只能落在合法目标集合，gadget 地址不在白名单就拒绝执行</p><div class="mono">Clang CFI / endbr64</div></div>
</div>
<div class="ssub">攻防轮回：CET 普及时，攻击者转向 JOP/COP —— 用 call/jmp 结尾的 gadget 绕开影子栈</div>`,
    ),
  },
];

export const ropChainAnim = pack({
  title: "ROP链构造 — 栈上的节目单与逐格弹跳",
  autoPlay: true,
  steps,
});
