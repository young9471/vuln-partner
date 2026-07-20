/* atom73 ASLR技术 — 分步动画
 * 叙事线：无 ASLR 基址固定 → 开 ASLR 两次运行地图对比 → 硬编码地址失效 → 信息泄露成为前置 → 与 NX 的防御纵深
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 内存地图样式 */
const MAP_CSS = `
.maps { display:flex; gap:24px; }
.mmap { width:240px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.mhead { font-size:11px; font-weight:700; color:${C.text}; text-align:center; padding:6px 0; border-bottom:1px solid ${C.border}; background:#0d1b2e; }
.seg { display:flex; align-items:center; height:34px; border-bottom:1px solid #16263f; font-family:monospace; font-size:11px; }
.seg:last-child { border-bottom:none; }
.sname { width:64px; color:${C.text}; padding-left:10px; flex-shrink:0; }
.sbase { color:${C.amber}; padding-left:6px; }
.seg.stack { background:#FFB30010; } .seg.heap { background:#00E5FF10; } .seg.libc { background:#4A9EFF10; }
.seg.stack .sname { color:${C.amber}; } .seg.heap .sname { color:${C.cyan}; } .seg.libc .sname { color:${C.blue}; }
.same { color:${C.green}; font-size:10px; }
.diff { color:${C.red}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "无 ASLR：每次运行，地址都一样",
    description:
      "传统加载方式下，程序的栈、堆、共享库都被放在固定基址上。同一程序跑两次，内存地图完全一样——攻击者在自己机器上调好 exploit，拿到目标机器上照用，硬编码的地址百发百中。",
    html: scene(
      MAP_CSS,
      `
<div class="stitle">两次运行 = 两张完全相同的地图</div>
<div class="maps">
  <div class="mmap">
    <div class="mhead">第 1 次运行</div>
    <div class="seg stack"><span class="sname">stack</span><span class="sbase">0x7FFFFFF0</span></div>
    <div class="seg heap"><span class="sname">heap</span><span class="sbase">0x00555000</span></div>
    <div class="seg libc"><span class="sname">libc</span><span class="sbase">0x7F77A000</span></div>
  </div>
  <div class="mmap">
    <div class="mhead">第 2 次运行</div>
    <div class="seg stack"><span class="sname">stack</span><span class="sbase">0x7FFFFFF0</span><span class="same">&nbsp;=</span></div>
    <div class="seg heap"><span class="sname">heap</span><span class="sbase">0x00555000</span><span class="same">&nbsp;=</span></div>
    <div class="seg libc"><span class="sname">libc</span><span class="sbase">0x7F77A000</span><span class="same">&nbsp;=</span></div>
  </div>
</div>
<div class="ssub">基址固定 → <span class="mono" style="color:${C.red};">system()、gadget、buffer 地址都可硬编码</span> —— exploit 可以「一次编写，到处运行」</div>`,
    ),
  },
  {
    title: "开 ASLR：每次启动重新掷骰子",
    description:
      "ASLR（地址空间布局随机化）在进程启动时为栈、堆、mmap 区域和共享库各自加上随机偏移。程序内部的相对布局不变，但绝对地址每次都不同——同一份二进制，每次运行都是一张新地图。",
    html: scene(
      MAP_CSS +
      `
.dice { font-size:20px; animation:kpulse 1.4s ease-in-out infinite; }
`,
      `
<div class="stitle">基址 = 固定模板 + 随机偏移 <span class="dice">🎲</span></div>
<div class="maps">
  <div class="mmap">
    <div class="mhead">进程 A</div>
    <div class="seg stack"><span class="sname">stack</span><span class="sbase">0x7FF3C210</span></div>
    <div class="seg heap"><span class="sname">heap</span><span class="sbase">0x00A1F000</span></div>
    <div class="seg libc"><span class="sname">libc</span><span class="sbase">0x7F44D000</span></div>
  </div>
  <div class="mmap" style="animation:kblink 2s ease-in-out infinite; color:${C.red};">
    <div class="mhead">进程 B</div>
    <div class="seg stack"><span class="sname">stack</span><span class="sbase">0x7FE8A940</span><span class="diff">&nbsp;≠</span></div>
    <div class="seg heap"><span class="sname">heap</span><span class="sbase">0x0137B000</span><span class="diff">&nbsp;≠</span></div>
    <div class="seg libc"><span class="sname">libc</span><span class="sbase">0x7F91B000</span><span class="diff">&nbsp;≠</span></div>
  </div>
</div>
<div class="ssub">段内相对偏移不变（libc 中 system 的偏移仍是 0x4F550），变的只是「从哪里开始数」</div>`,
    ),
  },
  {
    title: "硬编码地址：一猜就错",
    description:
      "exploit 里写死的返回地址、system() 地址，在 ASLR 面前全部变成彩票。64 位 Linux 下栈的熵约 28~29 位，单次猜中的概率以亿计；猜错的后果是进程崩溃——对守护型服务，每次猜错还可能触发报警。",
    html: scene(
      MAP_CSS +
      `
.miss { border:1px solid ${C.red}; background:#FF525215; border-radius:10px; padding:10px 18px; text-align:center; }
.miss .mark { font-size:22px; color:${C.red}; }
`,
      `
<div class="stitle">exploit 里的旧地图，对不上新世界</div>
<div class="row" style="gap:24px; align-items:center;">
  <div class="mmap" style="width:260px;">
    <div class="mhead">攻击者硬编码的假设</div>
    <div class="seg"><span class="sname">ret addr</span><span class="sbase" style="color:${C.red};">0x7FFFFFF0</span></div>
    <div class="seg libc"><span class="sname">system</span><span class="sbase" style="color:${C.red};">0x7F77AF55</span></div>
    <div class="seg libc"><span class="sname">gadget</span><span class="sbase" style="color:${C.red};">0x7F78B213</span></div>
  </div>
  <div class="col" style="align-items:center; gap:8px;">
    <div style="font-size:20px; color:${C.amber};">vs</div>
    <div class="miss">
      <div class="mark">✗ 实际基址完全不同</div>
      <div class="mono" style="font-size:11px; color:${C.dim}; margin-top:4px;">RIP → 无效地址 → SIGSEGV</div>
    </div>
    <div class="ssub" style="text-align:center;">单次猜中概率 ≈ 1 / 2<sup>28</sup><br/>约 2.7 亿分之一</div>
  </div>
</div>`,
    ),
  },
  {
    title: "攻击者的前置条件：先泄露，再计算",
    description:
      "绕过 ASLR 的标准打法是信息泄露：利用格式化字符串、越界读等漏洞，先读出一个已知身份的指针（如 libc 某函数地址），减去它在 libc 中的固定偏移得到基址，再加上目标符号的偏移。ASLR 因此不再是独立的墙，而是把「地址谜题」变成攻击链上必须新增的一环。",
    html: scene(
      `
.lflow { display:flex; flex-direction:column; gap:8px; width:480px; }
.lrow { display:flex; align-items:center; gap:12px; border:1px solid ${C.border}; background:${C.panel}; border-radius:10px; padding:9px 14px; font-size:12px; }
.lnum { font-family:monospace; color:${C.amber}; font-weight:700; flex-shrink:0; }
.ltxt { color:${C.text}; }
.lmono { font-family:monospace; font-size:11px; color:${C.cyan}; margin-left:auto; }
.lrow.key { border-color:${C.amber}88; background:#FFB3000d; }
`,
      `
<div class="stitle">泄露 → 定位 → 计算</div>
<div class="lflow">
  <div class="lrow key"><span class="lnum">①</span><span class="ltxt">格式化字符串漏洞读出栈上的 <b>__libc_start_main+X</b> 返回地址</span><span class="lmono">leak = 0x7F91B4D3</span></div>
  <div class="lrow"><span class="lnum">②</span><span class="ltxt">减去该符号在 libc 中的固定偏移</span><span class="lmono">base = leak - 0x240D3</span></div>
  <div class="lrow"><span class="lnum">③</span><span class="ltxt">得到本次运行的 libc 基址</span><span class="lmono">libc = 0x7F91B000</span></div>
  <div class="lrow"><span class="lnum">④</span><span class="ltxt">基址 + 目标符号偏移 = 任意函数/字符串地址</span><span class="lmono">system = base + 0x4F550</span></div>
</div>
<div class="ssub">随机化没被「破解」，只是被信息泄露「抵消」—— 堵住泄露，ASLR 就重新生效</div>`,
    ),
  },
  {
    title: "与 NX 组合：真正的防御纵深",
    description:
      "拆开看，两道防线各有缺口：ASLR 怕泄露，NX 怕 ROP。但组合后攻击者必须同时做到——泄露地址（破 ASLR）、控制栈（过 Canary）、构造 ROP 链（绕 NX）。每一环都增加失败与暴露的概率，这正是「纵深防御」的含义。",
    html: scene(
      `
.maze { display:flex; align-items:center; gap:8px; font-family:monospace; font-size:12px; flex-wrap:wrap; justify-content:center; }
.gate { padding:10px 14px; border-radius:10px; border:1px solid ${C.green}77; background:#00C9A70d; color:${C.green}; text-align:center; }
.gate small { display:block; font-size:10px; color:${C.dim}; margin-top:3px; }
.garr { color:${C.amber}; font-size:16px; }
.prize { padding:10px 16px; border-radius:10px; border:1px solid ${C.red}; background:#FF525215; color:${C.red}; font-weight:700; }
`,
      `
<div class="stitle">攻击者要连闯三关</div>
<div class="maze">
  <div class="gate">信息泄露<small>绕过 ASLR，算出真实地址</small></div>
  <span class="garr">→</span>
  <div class="gate">Canary 校验<small>溢出时不能踩坏哨兵，或已知其值</small></div>
  <span class="garr">→</span>
  <div class="gate">ROP 链<small>绕过 NX，复用代码拼出逻辑</small></div>
  <span class="garr">→</span>
  <div class="prize">Shell</div>
</div>
<div class="col" style="align-items:center; gap:6px;">
  <div class="ssub">任何一关失败 = 进程崩溃 / 攻击暴露</div>
  <div class="ssub">防线之间还互相掩护：<b style="color:${C.text};">堵住泄露，ASLR 生效；杀掉可执行栈，泄露来的地址也只能用于 ROP</b></div>
</div>
<div class="ssub" style="color:${C.purple};">现代利用 = 多个漏洞的精密组合 —— 这正是漏洞研究的迷人之处</div>`,
    ),
  },
];

export const aslrAnim = pack({
  title: "ASLR技术 — 让内存地图每次都重画",
  autoPlay: true,
  steps,
});
