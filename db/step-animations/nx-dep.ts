/* atom72 NX/DEP保护 — 分步动画
 * 叙事线：内存页权限位 → 无 NX 时 shellcode 直接跑 → 开 NX 后跳转触发 fault → 攻击者转向 ROP → 攻防博弈
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 内存页 + 权限标签样式 */
const PAGE_CSS = `
.pages { display:flex; flex-direction:column; width:420px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.prow { display:flex; align-items:center; height:36px; border-bottom:1px solid #16263f; }
.prow:last-child { border-bottom:none; }
.pname { width:110px; font-size:12px; font-family:monospace; padding-left:12px; color:${C.text}; flex-shrink:0; }
.perm { display:flex; gap:6px; margin-left:12px; }
.pbit { font-size:10px; font-family:monospace; width:22px; height:22px; display:flex; align-items:center; justify-content:center; border-radius:5px; border:1px solid currentColor; font-weight:700; }
.on { opacity:1; } .off { opacity:0.25; text-decoration:line-through; }
.pr { color:${C.blue}; } .pw { color:${C.amber}; } .px { color:${C.red}; }
.pnote { flex:1; text-align:right; font-size:10px; color:${C.dim}; padding-right:12px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "内存页的权限位：R / W / X",
    description:
      "现代操作系统按页管理内存，每个页表项带有权限位：R（可读）、W（可写）、X（可执行）。CPU 取指令前会检查目标页是否有 X 权限——没有就直接触发页错误。数据与代码因此可以在硬件层面被分开。",
    html: scene(
      PAGE_CSS,
      `
<div class="stitle">每个内存页都有自己的「通行证」</div>
<div class="pages">
  <div class="prow"><span class="pname">.text 代码段</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw off">W</span><span class="pbit px on">X</span></span><span class="pnote">程序自身的指令</span></div>
  <div class="prow"><span class="pname">.data 数据段</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw on">W</span><span class="pbit px off">X</span></span><span class="pnote">全局变量</span></div>
  <div class="prow"><span class="pname">heap 堆</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw on">W</span><span class="pbit px off">X</span></span><span class="pnote">动态分配的数据</span></div>
  <div class="prow"><span class="pname">stack 栈</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw on">W</span><span class="pbit px" id="xbit">X</span></span><span class="pnote">局部变量、返回地址</span></div>
</div>
<div class="ssub">栈本质上是<strong style="color:${C.text};">数据</strong> —— 它需要 R+W，但真的需要 X 吗？</div>`,
    ),
  },
  {
    title: "无 NX：栈可执行，shellcode 直接跑",
    description:
      "早期 x86 没有硬件级的执行权限位，栈默认可执行。攻击者把 shellcode 写进 buffer、把返回地址指向它，CPU 就会毫无阻碍地执行这些「数据」——注入即执行，利用链短得惊人。",
    html: scene(
      PAGE_CSS +
      `
.sc { background:#0d1b2e; border:1px solid ${C.cyan}55; border-radius:8px; padding:8px 14px; font-family:monospace; font-size:12px; color:${C.cyan}; }
.go { font-size:22px; color:${C.green}; animation:kflow 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle">栈带 X 权限：数据即代码</div>
<div class="row" style="gap:24px; align-items:center;">
  <div class="pages" style="width:340px;">
    <div class="prow"><span class="pname">stack</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw on">W</span><span class="pbit px on">X</span></span><span class="pnote" style="color:${C.red};">可执行！</span></div>
    <div class="prow"><span class="pname" style="font-size:11px; color:${C.cyan};">├ buffer</span><span class="sc mono" style="border:none; padding:2px 8px; background:none;">\\x31\\xc0\\x50\\x68\\x2f\\x2f\\x73\\x68…</span></div>
    <div class="prow"><span class="pname" style="font-size:11px; color:${C.red};">└ ret addr</span><span class="mono" style="font-size:11px; color:${C.red}; margin-left:12px;">→ 指向 buffer</span></div>
  </div>
  <div class="col" style="align-items:center; gap:8px;">
    <div class="go">⤵</div>
    <div class="panel mono" style="border-color:${C.green}; color:${C.green}; font-size:13px; text-align:center;">CPU 直接执行<br/>拿到 Shell ✓</div>
    <div class="ssub" style="text-align:center;">没有硬件拦阻，<br/>注入 = 执行</div>
  </div>
</div>`,
    ),
  },
  {
    title: "开启 NX：跳向数据页 = 当场 fault",
    description:
      "NX（No-eXecute，Windows 叫 DEP）利用页表的 X 位把栈标记为 RW 但非 X。返回地址仍然可以被覆写、RIP 仍然会被指到 shellcode——但 CPU 取指那一刻发现目标页不可执行，立刻抛出页错误，进程崩溃。劫持发生了，执行却没有。",
    html: scene(
      PAGE_CSS +
      `
.fault { border:1px solid ${C.red}; background:#FF525215; border-radius:10px; padding:12px 22px; text-align:center; }
.fault .mark { font-size:26px; color:${C.red}; animation:kpulse 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle">NX 开启：栈 = R+W，没有 X</div>
<div class="row" style="gap:24px; align-items:center;">
  <div class="pages" style="width:340px;">
    <div class="prow" style="animation:kblink 1.4s ease-in-out infinite; color:${C.red};"><span class="pname">stack</span><span class="perm"><span class="pbit pr on">R</span><span class="pbit pw on">W</span><span class="pbit px off">X</span></span><span class="pnote" style="color:${C.red};">不可执行</span></div>
    <div class="prow"><span class="pname" style="font-size:11px; color:${C.cyan};">├ buffer</span><span class="mono" style="font-size:11px; color:${C.cyan}; margin-left:12px;">\\x31\\xc0\\x50\\x68…（只是数据）</span></div>
    <div class="prow"><span class="pname" style="font-size:11px; color:${C.red};">└ RIP →</span><span class="mono" style="font-size:11px; color:${C.red}; margin-left:12px;">仍被指向 buffer</span></div>
  </div>
  <div class="col" style="align-items:center; gap:8px;">
    <div class="fault">
      <div class="mark">⚠</div>
      <div class="mono" style="font-size:12px; color:${C.red}; font-weight:700;">PAGE FAULT<br/>SIGSEGV</div>
    </div>
    <div class="ssub" style="text-align:center;">CPU 取指时检查权限<br/>进程崩溃，shellcode 零执行</div>
  </div>
</div>`,
    ),
  },
  {
    title: "攻击者的回应：ROP 复用已有代码",
    description:
      "注入的代码跑不了，攻击者就不再注入代码——转而复用程序与 libc 里已有的可执行片段（gadget）。在栈上摆一串 gadget 地址，每个 gadget 以 ret 结尾，像接力一样串联出完整逻辑。栈上只有地址（数据），指令全部来自合法的可执行页，NX 无从拦截。",
    html: scene(
      `
.rop { display:flex; flex-direction:column; width:380px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.rrow { display:flex; align-items:center; height:32px; border-bottom:1px solid #16263f; font-family:monospace; font-size:11px; }
.rrow:last-child { border-bottom:none; }
.ridx { width:80px; color:${C.dim}; text-align:right; padding-right:10px; flex-shrink:0; }
.rval { color:${C.amber}; padding-left:8px; }
.gadgets { border:1px solid ${C.cyan}55; background:#00E5FF0a; border-radius:10px; padding:10px 14px; font-family:monospace; font-size:11px; line-height:2; color:${C.cyan}; }
.relay { font-size:16px; color:${C.amber}; animation:kflow 1.1s ease-in-out infinite; }
`,
      `
<div class="stitle">ROP：不注入代码，只「拼」代码</div>
<div class="row" style="gap:24px; align-items:center;">
  <div class="rop">
    <div class="rrow"><span class="ridx">ret addr →</span><span class="rval">gadget1 地址（pop rdi; ret）</span></div>
    <div class="rrow"><span class="ridx">+8</span><span class="rval">0x6e69622f（"/bin"）</span></div>
    <div class="rrow"><span class="ridx">+16</span><span class="rval">gadget2 地址（pop rsi; ret）</span></div>
    <div class="rrow"><span class="ridx">+24</span><span class="rval">0</span></div>
    <div class="rrow"><span class="ridx">+32</span><span class="rval">system() 地址</span></div>
  </div>
  <div class="relay">⟶</div>
  <div class="gadgets">
    libc 中的 gadget（都有 X 权限）：<br/>
    pop rdi ; ret<br/>
    pop rsi ; ret<br/>
    system()
  </div>
</div>
<div class="ssub">栈上全是「地址数据」，执行的每一条指令都来自合法代码页 —— NX 被绕过</div>`,
    ),
  },
  {
    title: "攻防博弈：NX 改变了什么",
    description:
      "NX 没有杀死漏洞利用，但抬高了门槛：攻击者必须知道足够多的 gadget 地址，利用从「写一段字节」变成「解一道地址谜题」。这正好与 ASLR 形成互补——NX 逼你复用代码，ASLR 让你找不到代码。",
    html: scene(
      `
.vs { display:flex; gap:18px; }
.vcol { width:300px; border:1px solid ${C.border}; background:${C.panel}; border-radius:12px; padding:14px 16px; }
.vcol h5 { font-size:13px; margin-bottom:8px; }
.vcol.atk h5 { color:${C.red}; } .vcol.def h5 { color:${C.green}; }
.vcol li { font-size:11px; color:${C.dim}; line-height:1.9; list-style:none; padding-left:14px; position:relative; }
.vcol li::before { content:"·"; position:absolute; left:2px; color:${C.text}; }
.combo { border:1px solid ${C.green}66; background:#00C9A710; border-radius:10px; padding:10px 20px; font-size:12px; color:${C.green}; text-align:center; }
`,
      `
<div class="stitle">一道防线带来的连锁反应</div>
<div class="vs">
  <div class="vcol atk"><h5>NX 之前</h5>
    <li>注入 shellcode → 跳转 → 执行</li>
    <li>利用链短，编写门槛低</li>
    <li>地址靠 NOP sled 即可蒙中</li>
  </div>
  <div class="vcol def"><h5>NX 之后</h5>
    <li>注入代码失效，必须 ROP</li>
    <li>依赖 gadget 与函数的确切地址</li>
    <li>栈上没有 X，任何注入都是死数据</li>
  </div>
</div>
<div class="combo">NX 逼攻击者复用代码 → ASLR 让代码地址随机 → 两者叠加，硬编码地址的 exploit 基本失效</div>
<div class="ssub">防御的价值不在于「绝对安全」，而在于把攻击成本抬高到不划算（配合原子 #73 一起理解）</div>`,
    ),
  },
];

export const nxDepAnim = pack({
  title: "NX/DEP保护 — 让数据永远只是数据",
  autoPlay: true,
  steps,
});
