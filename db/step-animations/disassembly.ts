/* atom21 反汇编原理 — 分步动画
 * 叙事线：机器码→指令的对应 → 线性扫描 → 递归下降 → 花指令/数据混代码的欺骗 → 工具实践要点
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 字节-指令对照行通用样式 */
const CODE_CSS = `
.codewrap { display:flex; flex-direction:column; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:12px; width:460px; }
.crow { display:flex; border-bottom:1px solid #16263f; }
.crow:last-child { border-bottom:none; }
.crow .a { width:88px; color:${C.dim}; text-align:right; padding:7px 10px; flex-shrink:0; font-size:10px; align-self:center; }
.crow .b { width:150px; color:${C.amber}; padding:7px 10px; letter-spacing:1px; }
.crow .m { flex:1; color:${C.cyan}; padding:7px 10px; }
.hi { color:${C.dim}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "机器码如何变成指令",
    description:
      "反汇编就是查指令编码表：把字节流按 x86 指令格式切分，前缀、opcode、ModR/M、立即数逐段解析。例如 55 是 push ebp 的单字节 opcode，8B EC 是 mov ebp, esp。x86 指令变长（1~15 字节），从哪儿开始切，决定了后面的一切。",
    html: scene(
      CODE_CSS +
      `
.seg { display:flex; gap:10px; align-items:center; }
.segbox { padding:5px 10px; border-radius:6px; border:1px solid ${C.border}; background:${C.panel}; font-family:monospace; font-size:12px; }
`,
      `
<div class="stitle">字节流 → 指令：一个标准函数序言</div>
<div class="codewrap">
  <div class="crow"><span class="a">0x401000</span><span class="b">55</span><span class="m">push ebp</span></div>
  <div class="crow"><span class="a">0x401001</span><span class="b">8B EC</span><span class="m">mov ebp, esp</span></div>
  <div class="crow"><span class="a">0x401003</span><span class="b">83 EC 20</span><span class="m">sub esp, 0x20</span></div>
  <div class="crow"><span class="a">0x401006</span><span class="b">68 34 12 40 00</span><span class="m">push 0x401234</span></div>
  <div class="crow"><span class="a">0x40100B</span><span class="b">E8 F0 FF FF FF</span><span class="m">call 0x401000</span></div>
</div>
<div class="row" style="gap:14px;">
  <div class="seg"><span class="segbox" style="color:${C.amber};">55</span><span class="hi">= opcode（单字节指令）</span></div>
  <div class="seg"><span class="segbox" style="color:${C.amber};">8B EC</span><span class="hi">= opcode + ModR/M（寄存器寻址）</span></div>
</div>
<div class="ssub">变长指令集：每条 1~15 字节，边界全靠从上一条的结尾接着算</div>`,
    ),
  },
  {
    title: "线性扫描：顺着字节一路翻译",
    description:
      "线性扫描（Linear Sweep）从 .text 区段开头开始，解一条指令、前进相应长度、再解下一条，直到区段结束。实现简单、覆盖率高，objdump 用的就是这种方式。它的致命假设是：区段里每个字节都是代码。",
    html: scene(
      CODE_CSS +
      `
.scan { position:relative; }
.scanline { position:absolute; left:0; right:0; height:29px; border:1px solid ${C.green}; border-radius:4px; background:#00C9A710; animation:scan 3s ease-in-out infinite; }
@keyframes scan { 0%,100%{ top:0; } 50%{ top:116px; } }
`,
      `
<div class="stitle">线性扫描：一条扫到底，不回头</div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="codewrap scan" style="width:380px;">
    <div class="scanline"></div>
    <div class="crow"><span class="a">0x401000</span><span class="b">55</span><span class="m">push ebp</span></div>
    <div class="crow"><span class="a">0x401001</span><span class="b">8B EC</span><span class="m">mov ebp, esp</span></div>
    <div class="crow"><span class="a">0x401003</span><span class="b">83 EC 20</span><span class="m">sub esp, 0x20</span></div>
    <div class="crow"><span class="a">0x401006</span><span class="b">C3</span><span class="m">ret</span></div>
    <div class="crow"><span class="a">0x401007</span><span class="b">90</span><span class="m">nop</span></div>
  </div>
  <div class="col" style="gap:12px; max-width:250px;">
    <div class="row"><span class="tag" style="color:${C.green};">优点</span><span class="hi">简单、100% 覆盖整个区段</span></div>
    <div class="row"><span class="tag" style="color:${C.red};">缺点</span><span class="hi">把数据也当指令翻译，错了还不自知</span></div>
    <div class="ssub" style="text-align:left;">代表工具：GNU objdump</div>
  </div>
</div>`,
    ),
  },
  {
    title: "递归下降：跟着控制流走",
    description:
      "递归下降（Recursive Descent）从入口点开始，只在真实的执行路径上反汇编：遇到 call/jmp 就跟随目标，遇到 ret 就停止这条路径，遇到条件跳转则两条分支都探索。它绕开了嵌在代码里的数据，代价是间接跳转（call eax）可能跟丢，覆盖率不保证完整。",
    html: scene(
      `
.cfg { display:flex; flex-direction:column; align-items:center; gap:10px; font-family:monospace; font-size:11px; }
.bblk { padding:8px 16px; border-radius:8px; border:1px solid ${C.cyan}; background:#00E5FF10; color:${C.cyan}; }
.bblk.skip { border:1px dashed ${C.dim}; background:transparent; color:${C.dim}; }
.bblk.branch { border-color:${C.amber}; background:#FFB30010; color:${C.amber}; }
.farr { color:${C.green}; }
.noarr { color:${C.dim}; font-size:10px; }
`,
      `
<div class="stitle">递归下降：执行到哪儿，翻译到哪儿</div>
<div class="cfg">
  <div class="bblk">入口 0x401000：push ebp; mov ebp,esp …</div>
  <div class="farr">↓ 顺序执行</div>
  <div class="bblk branch">0x401012：jz 0x401030（条件跳，两条都探）</div>
  <div class="row" style="gap:70px; align-items:flex-start;">
    <div class="col" style="align-items:center; gap:8px;">
      <div class="farr">↓ 不跳</div>
      <div class="bblk">0x401018：call 0x401200 → 跟随</div>
    </div>
    <div class="col" style="align-items:center; gap:8px;">
      <div class="farr">↘ 跳转</div>
      <div class="bblk">0x401030：xor eax,eax; ret → 路径结束</div>
    </div>
  </div>
  <div class="bblk skip">0x401020~0x40102F：执行不到的嵌入数据 → 跳过 ✓</div>
</div>
<div class="ssub">代表工具：IDA Pro、Ghidra —— 覆盖更准，但 call eax 这类间接跳转可能漏路径</div>`,
    ),
  },
  {
    title: "欺骗反汇编器：花指令与数据混代码",
    description:
      "恶意代码常故意埋雷：在跳转后塞入垃圾字节，或用 'jmp +1' 让下一条指令从字节中间开始。线性扫描会错位翻译出一片假指令；递归下降若漏掉某个入口，也会漏掉整段真实代码。同一种字节序列，从不同偏移切开就是两套完全不同的指令。",
    html: scene(
      CODE_CSS +
      `
.crow.bad .b { color:${C.red}; } .crow.bad .m { color:${C.red}; text-decoration:line-through; }
.crow.real .b { color:${C.green}; } .crow.real .m { color:${C.green}; }
.vs { font-size:13px; color:${C.dim}; }
`,
      `
<div class="stitle mono">EB FF C0 48 89 45 —— 两种切法，两种真相</div>
<div class="row" style="gap:36px; align-items:flex-start;">
  <div class="col" style="gap:6px; align-items:center;">
    <div class="codewrap" style="width:330px;">
      <div class="crow"><span class="a">从 0x401000 切</span><span class="b">EB FF</span><span class="m" style="color:${C.amber};">jmp +1</span></div>
      <div class="crow bad"><span class="a">0x401002</span><span class="b">C0 48 89</span><span class="m">ror byte [eax-0x77], ?</span></div>
      <div class="crow bad"><span class="a">0x401005</span><span class="b">45</span><span class="m">inc ebp</span></div>
    </div>
    <div class="hi" style="color:${C.red};">线性扫描被骗：错位全是假指令</div>
  </div>
  <div class="col" style="gap:6px; align-items:center;">
    <div class="codewrap" style="width:330px;">
      <div class="crow"><span class="a">从 0x401000 切</span><span class="b">EB FF</span><span class="m" style="color:${C.amber};">jmp +1</span></div>
      <div class="crow real"><span class="a">跳到 0x401003</span><span class="b">48 89 45 …</span><span class="m">mov [rbp+…], rax</span></div>
    </div>
    <div class="hi" style="color:${C.green};">真实路径：jmp 跳过了垃圾字节 C0</div>
  </div>
</div>
<div class="ssub">反花指令、自修改代码、代码中嵌数据 —— 都是利用"切分点不唯一"这个弱点</div>`,
    ),
  },
  {
    title: "实践要点：工具与交叉验证",
    description:
      "实战中没有完美算法：IDA/Ghidra 用递归下降为主、线性扫描兜底，再配合识别编译器函数特征码（FLIRT）和类型库。分析者的价值在于发现工具跟丢的地方——间接跳转、异常处理、嵌入数据，然后手动划定代码与数据的边界。",
    html: scene(
      `
.tgrid { display:flex; gap:14px; }
.tcard { width:200px; border:1px solid ${C.border}; background:${C.panel}; border-radius:12px; padding:12px 14px; }
.tcard h5 { font-size:13px; margin-bottom:6px; }
.tcard p { font-size:11px; color:${C.dim}; line-height:1.6; }
.tcard.c1 h5 { color:${C.cyan}; } .tcard.c2 h5 { color:${C.green}; } .tcard.c3 h5 { color:${C.amber}; }
.flow { display:flex; align-items:center; gap:10px; font-family:monospace; font-size:11px; }
.flow .nd { padding:6px 12px; border:1px solid ${C.border}; border-radius:8px; background:${C.panel}; color:${C.text}; }
.flow .ar { color:${C.dim}; }
`,
      `
<div class="stitle">实战：没有银弹，只有组合</div>
<div class="tgrid">
  <div class="tcard c1"><h5>混合策略</h5><p>IDA/Ghidra：递归下降为主，剩余区域线性扫描兜底，尽量不漏不错</p></div>
  <div class="tcard c2"><h5>特征辅助</h5><p>FLIRT 签名识别库函数，跳过已知代码，把精力留给真正的业务逻辑</p></div>
  <div class="tcard c3"><h5>人工介入</h5><p>间接跳转跟丢、代码数据混淆处，手动标记 C（代码）/ D（数据）修正</p></div>
</div>
<div class="flow">
  <span class="nd">加载 PE → 找 .text</span><span class="ar">→</span>
  <span class="nd">从 OEP 递归下降</span><span class="ar">→</span>
  <span class="nd">特征码识别库函数</span><span class="ar">→</span>
  <span class="nd" style="border-color:${C.amber}; color:${C.amber};">人工修补盲区</span>
</div>
<div class="ssub">静态结果存疑时，用动态调试（断点、单步）验证真实执行路径 —— 见原子 #26</div>`,
    ),
  },
];

export const disassemblyAnim = pack({
  title: "反汇编原理 — 从字节流到指令的两种切法",
  autoPlay: true,
  steps,
});
