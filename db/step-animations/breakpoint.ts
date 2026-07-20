/* atom26 断点调试原理 — 分步动画
 * 叙事线：正常指令流 → INT3 软件断点（0xCC 覆写）→ 异常交给调试器 → 单步执行（TF 标志）→ 硬件断点对比
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 指令流通用样式 */
const FLOW_CSS = `
.flow2 { display:flex; flex-direction:column; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:12px; width:420px; }
.irow2 { display:flex; border-bottom:1px solid #16263f; position:relative; }
.irow2:last-child { border-bottom:none; }
.irow2 .a { width:84px; color:${C.dim}; text-align:right; padding:7px 10px; flex-shrink:0; font-size:10px; align-self:center; }
.irow2 .b { width:110px; color:${C.amber}; padding:7px 10px; }
.irow2 .m { flex:1; color:${C.cyan}; padding:7px 10px; }
.eip { position:absolute; right:-118px; top:50%; transform:translateY(-50%); font-size:11px; color:${C.green}; font-family:monospace; animation:kpulse 1.2s ease-in-out infinite; }
.hi { color:${C.dim}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "正常指令流：CPU 一路向下",
    description:
      "没有被调试时，EIP 沿指令顺序推进，程序全速运行。调试的本质是在这条流上制造一个\"暂停点\"，让执行权在某条指令前停下来，交给调试器检查寄存器和内存。",
    html: scene(
      FLOW_CSS,
      `
<div class="stitle">未调试时：指令顺序执行，EIP 单调推进</div>
<div class="row" style="align-items:flex-start;">
  <div class="flow2">
    <div class="irow2"><span class="a">0x401000</span><span class="b">55</span><span class="m">push ebp</span></div>
    <div class="irow2"><span class="a">0x401001</span><span class="b">8B EC</span><span class="m">mov ebp, esp</span></div>
    <div class="irow2"><span class="a">0x401003</span><span class="b">83 EC 20</span><span class="m">sub esp, 0x20</span><span class="eip">← EIP</span></div>
    <div class="irow2"><span class="a">0x401006</span><span class="b">E8 25 00 00 00</span><span class="m">call 0x401030</span></div>
    <div class="irow2"><span class="a">0x40100B</span><span class="b">83 C4 04</span><span class="m">add esp, 4</span></div>
    <div class="irow2"><span class="a">0x40100E</span><span class="b">C3</span><span class="m">ret</span></div>
  </div>
  <div style="width:118px;"></div>
</div>
<div class="ssub">没有断点时调试器完全不在场 —— 程序以原生速度跑完</div>`,
    ),
  },
  {
    title: "软件断点：0xCC 覆写首字节",
    description:
      "设断点时，调试器把目标指令的第一个字节改成 0xCC（INT3 指令），原字节被悄悄保存。程序仍照常运行，直到执行到那个位置——一条原本 5 字节的 call，现在以单字节 INT3 开头。",
    html: scene(
      FLOW_CSS +
      `
.irow2.hit { background:#FF525214; }
.irow2.hit .b { color:${C.red}; font-weight:700; animation:kblink 1.2s ease-in-out infinite; }
.irow2.hit .m { color:${C.red}; }
.save { display:flex; align-items:center; gap:8px; font-family:monospace; font-size:11px; color:${C.text}; }
.save .tag2 { padding:4px 10px; border:1px solid ${C.amber}; border-radius:8px; color:${C.amber}; background:#FFB30010; }
`,
      `
<div class="stitle">F9 下断点：<span class="mono" style="color:${C.red};">0xCC</span> 盖住了指令的第一个字节</div>
<div class="flow2">
  <div class="irow2"><span class="a">0x401000</span><span class="b">55</span><span class="m">push ebp</span></div>
  <div class="irow2"><span class="a">0x401001</span><span class="b">8B EC</span><span class="m">mov ebp, esp</span></div>
  <div class="irow2"><span class="a">0x401003</span><span class="b">83 EC 20</span><span class="m">sub esp, 0x20</span></div>
  <div class="irow2 hit"><span class="a">0x401006</span><span class="b">CC</span><span class="m">int3 ← 原字节 E8 被覆写！</span></div>
  <div class="irow2"><span class="a">0x40100B</span><span class="b">83 C4 04</span><span class="m">add esp, 4</span></div>
  <div class="irow2"><span class="a">0x40100E</span><span class="b">C3</span><span class="m">ret</span></div>
</div>
<div class="save">
  <span class="tag2">调试器内部记录：0x401006 原字节 = E8</span>
  <span class="hi">反汇编窗口仍显示 call —— 原字节只是被"藏"起来了</span>
</div>`,
    ),
  },
  {
    title: "触发：异常把执行权交给调试器",
    description:
      "CPU 执行到 0xCC 会触发 INT3 异常，操作系统按异常处理链找到调试器。调试器把 EIP 回退 1 字节指向断点地址，恢复原来的字节，然后停在那里等你检查：寄存器、栈、内存此刻全是活的现场。",
    html: scene(
      `
.chain3 { display:flex; align-items:center; gap:12px; }
.cnode { width:150px; text-align:center; padding:12px 8px; border:1px solid ${C.border}; border-radius:12px; background:${C.panel}; }
.cnode h6 { font-size:12px; margin-bottom:5px; }
.cnode p { font-size:10px; color:${C.dim}; line-height:1.5; }
.cnode.n1 h6 { color:${C.red}; } .cnode.n2 h6 { color:${C.purple}; } .cnode.n3 h6 { color:${C.green}; }
.carr { color:${C.amber}; font-size:20px; animation:kslide 0.8s ease both; }
.snap { display:flex; gap:10px; font-family:monospace; font-size:11px; }
.snap span { padding:5px 12px; border:1px solid ${C.green}55; border-radius:8px; color:${C.green}; background:#00C9A710; }
`,
      `
<div class="stitle">执行到 0xCC → 程序"停"在调试器手里</div>
<div class="chain3">
  <div class="cnode n1"><h6>① CPU 执行 INT3</h6><p>触发 #BP 异常，当前指令流中断</p></div>
  <div class="carr">→</div>
  <div class="cnode n2"><h6>② 内核派发给调试器</h6><p>通过调试端口通知等待中的调试器进程</p></div>
  <div class="carr">→</div>
  <div class="cnode n3"><h6>③ 调试器接管</h6><p>EIP 回退到断点地址，恢复原字节 E8，程序冻结</p></div>
</div>
<div class="snap">
  <span>EAX=0x00000001</span><span>EBX=0x00405000</span><span>ESP=0x0019FF2C</span><span>EIP=0x00401006 ■</span>
</div>
<div class="ssub">这就是"命中断点"的瞬间：整条指令流停在 0x401006，现场可随意翻看</div>`,
    ),
  },
  {
    title: "单步执行：TF 标志的慢动作",
    description:
      "按 F7 单步时，调试器设置 EFLAGS 的 TF 位（Trap Flag）。此后每执行完一条指令，CPU 自动触发 #DB 单步异常，控制权又回到调试器。于是程序变成逐帧播放：执行一条 → 停下 → 等你再按。",
    html: scene(
      FLOW_CSS +
      `
.irow2.now { background:#00C9A714; }
.irow2.now .m { color:${C.green}; font-weight:700; }
.eflags { display:flex; align-items:center; gap:10px; font-family:monospace; font-size:11px; }
.flagbox { padding:6px 14px; border:1px solid ${C.amber}; border-radius:8px; color:${C.amber}; background:#FFB30010; animation:kpulse 1.4s ease-in-out infinite; }
`,
      `
<div class="stitle">TF=1：每条指令执行完都自动断一次</div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="flow2" style="width:360px;">
    <div class="irow2"><span class="a">0x401000</span><span class="b">55</span><span class="m">push ebp</span></div>
    <div class="irow2"><span class="a">0x401001</span><span class="b">8B EC</span><span class="m">mov ebp, esp</span></div>
    <div class="irow2 now"><span class="a">0x401003</span><span class="b">83 EC 20</span><span class="m">sub esp, 0x20</span><span class="eip">← 刚执行完，已冻结</span></div>
    <div class="irow2"><span class="a">0x401006</span><span class="b">E8 25 00 00 00</span><span class="m">call 0x401030 ← 下一步</span></div>
    <div class="irow2"><span class="a">0x40100B</span><span class="b">83 C4 04</span><span class="m">add esp, 4</span></div>
  </div>
  <div class="col" style="gap:12px; max-width:220px;">
    <div class="eflags"><span class="flagbox">EFLAGS.TF = 1</span></div>
    <div class="hi">执行 1 条 → #DB 异常 → 回调试器 → 等下一次 F7</div>
    <div class="hi" style="color:${C.cyan};">F7 步进（跟入 call） / F8 步过（call 算一条）</div>
  </div>
</div>
<div class="ssub">单步也是靠异常实现的 —— 调试的本质就是"借异常机制反复夺回控制权"</div>`,
    ),
  },
  {
    title: "硬件断点：DR 寄存器的另一种玩法",
    description:
      "CPU 提供 4 个调试寄存器 DR0~DR3，可直接监视地址：执行、写入或读写该地址时硬件触发 #DB，不改任何代码字节。因此它能在内存被改、代码被校验（反调试 CRC 检查）的场景下照常工作——但全世界只有 4 个名额。",
    html: scene(
      `
.dr { display:flex; flex-direction:column; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:11px; width:340px; }
.drow { display:flex; justify-content:space-between; padding:7px 12px; border-bottom:1px solid #16263f; }
.drow:last-child { border-bottom:none; }
.cmp { display:flex; width:560px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-size:11px; }
.cmp > div { flex:1; padding:10px 14px; }
.cmp .lft { border-right:1px solid #16263f; }
.cmp h6 { font-size:12px; margin-bottom:6px; }
.cmp ul { color:${C.dim}; line-height:1.8; }
`,
      `
<div class="stitle">硬件断点：CPU 替你盯着地址，不改一个字节</div>
<div class="dr">
  <div class="drow"><span style="color:${C.amber};">DR0</span><span style="color:${C.cyan};">0x00401006</span><span style="color:${C.dim};">执行断点</span></div>
  <div class="drow"><span style="color:${C.amber};">DR1</span><span style="color:${C.cyan};">0x0019FF00</span><span style="color:${C.dim};">写入断点（监视变量被改）</span></div>
  <div class="drow"><span style="color:${C.amber};">DR2</span><span style="color:${C.dim};">— 空闲 —</span></div>
  <div class="drow"><span style="color:${C.amber};">DR3</span><span style="color:${C.dim};">— 空闲 —</span></div>
</div>
<div class="cmp">
  <div class="lft">
    <h6 style="color:${C.red};">软件断点 INT3</h6>
    <ul>· 数量不限<br/>· 改写代码字节（可被发现）<br/>· 只能断"执行"</ul>
  </div>
  <div>
    <h6 style="color:${C.green};">硬件断点 DR0~DR3</h6>
    <ul>· 只有 4 个<br/>· 不改内存，过 CRC 自校验<br/>· 可断 执行 / 写入 / 读写</ul>
  </div>
</div>
<div class="ssub">反调试程序会扫描代码中的 0xCC、也会清空 DR 寄存器 —— 攻防都围绕这两套机制展开</div>`,
    ),
  },
];

export const breakpointAnim = pack({
  title: "断点调试原理 — 用异常机制夺回执行权",
  autoPlay: true,
  steps,
});
