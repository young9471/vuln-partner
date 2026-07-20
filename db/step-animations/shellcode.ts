/* atom63 Shellcode基础 — 分步动画
 * 叙事线：是什么 → 从 C 到机器码字节 → 注入后获得执行 → 坏字符与编码 → NOP sled
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 字节流样式 */
const BYTE_CSS = `
.bytes { display:flex; flex-wrap:wrap; gap:6px; justify-content:center; max-width:520px; }
.byte { font-family:monospace; font-size:12px; padding:5px 8px; border-radius:6px; border:1px solid ${C.border}; background:${C.panel}; color:${C.cyan}; }
.byte.bad { color:${C.red}; border-color:${C.red}; background:#FF525212; animation:kblink 1.2s ease-in-out infinite; }
.byte.enc { color:${C.purple}; border-color:${C.purple}; background:#a855f712; }
.codebox { background:#0d1b2e; border:1px solid ${C.border}; border-radius:10px; padding:12px 16px; font-family:monospace; font-size:12px; line-height:1.8; color:${C.text}; }
.kw { color:${C.purple}; } .fn { color:${C.blue}; } .str { color:${C.green}; } .cm { color:${C.dim}; }
.arrow { font-size:22px; color:${C.amber}; }
`;

/* 内存格子（复用栈溢出范本的视觉语言） */
const MEM_CSS = `
.mem { display:flex; flex-direction:column; width:380px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.mrow { display:flex; align-items:center; height:34px; border-bottom:1px solid #16263f; }
.mrow:last-child { border-bottom:none; }
.addr { width:92px; font-size:10px; color:${C.dim}; text-align:right; padding-right:10px; font-family:monospace; flex-shrink:0; }
.cell { flex:1; height:100%; display:flex; align-items:center; padding:0 12px; font-size:12px; font-family:monospace; }
.r-ret { background:#FF525212; } .r-ret .cell { color:${C.red}; }
.r-shell { background:#00E5FF10; } .r-shell .cell { color:${C.cyan}; }
.r-buf { background:#4A9EFF10; } .r-buf .cell { color:${C.blue}; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "Shellcode 是什么",
    description:
      "Shellcode 是一段位置无关（Position-Independent）的机器码：没有导入表、没有重定位信息、不依赖加载器，被放进任何内存地址都能直接执行。名字来自早期 exploit 的目标——弹出一个 shell。",
    html: scene(
      BYTE_CSS +
      `
.props { display:flex; gap:14px; }
.pcard { width:160px; border:1px solid ${C.border}; background:${C.panel}; border-radius:12px; padding:12px 14px; text-align:center; }
.pcard h5 { font-size:13px; color:${C.cyan}; margin-bottom:6px; }
.pcard p { font-size:11px; color:${C.dim}; line-height:1.55; }
.pcard.no { opacity:0.55; } .pcard.no h5 { color:${C.red}; text-decoration:line-through; }
`,
      `
<div class="stitle">Shellcode = 一段「裸」机器码</div>
<div class="bytes">
  <span class="byte">\\x31</span><span class="byte">\\xc0</span><span class="byte">\\x50</span><span class="byte">\\x68</span><span class="byte">\\x2f</span><span class="byte">\\x2f</span><span class="byte">\\x73</span><span class="byte">\\x68</span><span class="byte">\\x68</span><span class="byte">\\x2f</span><span class="byte">\\x62</span><span class="byte">\\x69</span><span class="byte">\\x6e</span><span class="byte">\\x89</span><span class="byte">\\xe3</span><span class="byte">\\xb0</span><span class="byte">\\x0b</span><span class="byte">\\xcd</span><span class="byte">\\x80</span>
</div>
<div class="props">
  <div class="pcard no"><h5>无导入表</h5><p>不靠动态链接，API/系统调用自己解决</p></div>
  <div class="pcard no"><h5>无重定位</h5><p>不假设自己被加载到哪个固定地址</p></div>
  <div class="pcard"><h5>位置无关</h5><p>用 call/pop 等技巧自定位，任何地址都能跑</p></div>
</div>
<div class="ssub">上例是经典的 Linux x86 execve("/bin/sh") shellcode，仅 19 字节</div>`,
    ),
  },
  {
    title: "从 C 代码到机器码字节",
    description:
      "编写流程：先用汇编写出功能（如 execve 系统调用），编译后用 objdump 提取 .text 段的原始字节，再逐字节检查是否含坏字符。C 代码只是用来理解语义——真正注入的是那一串十六进制字节。",
    html: scene(
      BYTE_CSS,
      `
<div class="stitle">语义 → 汇编 → 字节</div>
<div class="row" style="gap:14px; align-items:stretch;">
  <div class="codebox">
    <span class="cm">/* C 语义 */</span><br/>
    <span class="kw">char</span> *argv[] = {<span class="str">"/bin/sh"</span>, <span class="kw">NULL</span>};<br/>
    <span class="fn">execve</span>(argv[0], argv, <span class="kw">NULL</span>);
  </div>
  <div class="arrow" style="align-self:center;">→</div>
  <div class="codebox">
    <span class="cm">; x86 汇编</span><br/>
    xor eax, eax<br/>
    push eax<br/>
    push <span class="str">0x68732f2f</span>&nbsp;<span class="cm">;"//sh"</span><br/>
    push <span class="str">0x6e69622f</span>&nbsp;<span class="cm">;"/bin"</span><br/>
    mov ebx, esp<br/>
    mov al, <span class="fn">0x0b</span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span class="cm">;execve</span><br/>
    int <span class="fn">0x80</span>
  </div>
  <div class="arrow" style="align-self:center;">→</div>
  <div class="col" style="justify-content:center;">
    <div class="bytes" style="max-width:180px;">
      <span class="byte anim-slide">\\x31\\xc0</span>
      <span class="byte anim-slide" style="animation-delay:0.1s;">\\x50</span>
      <span class="byte anim-slide" style="animation-delay:0.2s;">\\x68\\x2f\\x2f\\x73\\x68</span>
      <span class="byte anim-slide" style="animation-delay:0.3s;">\\x68\\x2f\\x62\\x69\\x6e</span>
      <span class="byte anim-slide" style="animation-delay:0.4s;">\\x89\\xe3</span>
      <span class="byte anim-slide" style="animation-delay:0.5s;">\\xb0\\x0b</span>
      <span class="byte anim-slide" style="animation-delay:0.6s;">\\xcd\\x80</span>
    </div>
    <div class="ssub" style="text-align:center;">objdump 提取的字节</div>
  </div>
</div>`,
    ),
  },
  {
    title: "注入后如何获得执行",
    description:
      "Shellcode 只是数据，需要一次劫持才能变成指令。典型路径：栈溢出把 shellcode 写进 buffer，同时把返回地址覆写为 buffer 的地址；函数 ret 时 RIP 落到 shellcode 第一条指令，CPU 从此执行攻击者的代码。",
    html: scene(
      MEM_CSS +
      `
.scode { background:${C.cyan}30; color:#06202a; font-weight:700; border-radius:4px; padding:2px 6px; }
.jarrow { font-size:26px; color:${C.red}; animation:kflow 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle">溢出写入 + 跳转 = 执行权</div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="mem">
    <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell">→ 0x7FFF0EF0 <span style="color:${C.dim}; font-size:10px;">&nbsp;← 返回地址指向 buffer</span></div></div>
    <div class="mrow r-buf"><span class="addr">0x7FFF0F28</span><div class="cell">AAAA（saved EBP）</div></div>
    <div class="mrow r-shell"><span class="addr">0x7FFF0F10</span><div class="cell"><span class="scode">\\x89\\xe3\\xb0\\x0b\\xcd\\x80</span></div></div>
    <div class="mrow r-shell"><span class="addr">0x7FFF0F00</span><div class="cell"><span class="scode">\\x68\\x2f\\x62\\x69\\x6e</span></div></div>
    <div class="mrow r-shell"><span class="addr">0x7FFF0EF0</span><div class="cell"><span class="scode">\\x31\\xc0\\x50\\x68\\x2f…</span></div></div>
  </div>
  <div class="col" style="align-items:center; gap:8px; max-width:200px;">
    <div class="jarrow">⤵</div>
    <div class="panel mono" style="border-color:${C.red}; color:${C.red}; text-align:center; font-size:13px;">ret → RIP = 0x7FFF0EF0</div>
    <div class="ssub" style="text-align:center;">CPU 把栈上的「数据」<br/>当作指令开始执行</div>
  </div>
</div>`,
    ),
  },
  {
    title: "坏字符问题与编码",
    description:
      "漏洞触发路径往往经过字符串函数：strcpy 遇到 \\x00 就停止，gets/scanf 把空白符当分隔。shellcode 中一旦出现这些「坏字符」，注入就会被截断。解决办法是编码：用编码器把原始字节变形传输，头部带一小段解码器，运行时先自我还原再执行。",
    html: scene(
      BYTE_CSS +
      `
.trunc { border:1px dashed ${C.red}; border-radius:8px; padding:8px 12px; background:#FF525208; }
.pipeline { display:flex; align-items:center; gap:10px; font-family:monospace; font-size:12px; }
.pipeline .pn { padding:8px 12px; border-radius:8px; border:1px solid ${C.border}; background:${C.panel}; color:${C.text}; }
.pipeline .pa { color:${C.amber}; }
`,
      `
<div class="stitle">坏字符：半路被「吃掉」的字节</div>
<div class="trunc">
  <div class="row" style="gap:6px;">
    <span class="byte">\\x31</span><span class="byte">\\xc0</span><span class="byte">\\x50</span>
    <span class="byte bad">\\x00</span>
    <span class="byte" style="opacity:0.3; text-decoration:line-through;">\\x68\\x2f\\x2f\\x73\\x68…</span>
  </div>
  <div class="ssub" style="text-align:left; margin-top:6px; color:${C.red};">strcpy 在 \\x00 处停止 —— 后面的 shellcode 全部丢失</div>
</div>
<div class="pipeline">
  <span class="pn" style="color:${C.purple};">原始 shellcode</span><span class="pa">→ 编码器（XOR/自定义）→</span>
  <span class="pn"><span class="byte enc" style="border:none; padding:0; background:none;">\\x43\\x52\\xa7…（无坏字符）</span></span><span class="pa">→ 注入</span><span class="pa">→</span>
  <span class="pn" style="border-color:${C.green}; color:${C.green};">解码器先运行，原地还原</span>
</div>
<div class="ssub">内存中最终执行的还是原始字节 —— 编码只解决「运输」问题</div>`,
    ),
  },
  {
    title: "NOP sled：提高命中率",
    description:
      "注入时往往无法精确预知 buffer 的运行时地址，返回地址只能猜一个大概位置。NOP sled 用一大片 \\x90（空操作）铺在 shellcode 前面：只要猜中的地址落在 sled 任何一点，CPU 就会一路「滑行」到真正的 shellcode，把点命中变成面命中。",
    html: scene(
      MEM_CSS +
      `
.sled { background:#FFB30018; } .sled .cell { color:${C.amber}; }
.hit { border:2px solid ${C.green}; border-radius:6px; margin:3px; animation:kblink 1.4s ease-in-out infinite; color:${C.green}; }
`,
      `
<div class="stitle mono">\\x90 × N：把「点」变成「面」</div>
<div class="mem">
  <div class="mrow r-ret"><span class="addr">0x7FFF0F30</span><div class="cell"><span class="hit" style="padding:2px 6px;">→ 0x7FFF0F08（猜的地址）</span></div></div>
  <div class="mrow r-shell"><span class="addr">0x7FFF0F20</span><div class="cell"><span class="scode">\\xcd\\x80 ← 真正的 shellcode</span></div></div>
  <div class="mrow r-shell"><span class="addr">0x7FFF0F18</span><div class="cell"><span class="scode">\\x89\\xe3\\xb0\\x0b</span></div></div>
  <div class="mrow sled"><span class="addr">0x7FFF0F10</span><div class="cell">\\x90 \\x90 \\x90 \\x90 …</div></div>
  <div class="mrow sled"><span class="addr">0x7FFF0F08</span><div class="cell">\\x90 \\x90 \\x90 \\x90 … <span style="color:${C.green}; font-size:10px;">← 落点</span></div></div>
  <div class="mrow sled"><span class="addr">0x7FFF0F00</span><div class="cell">\\x90 \\x90 \\x90 \\x90 …</div></div>
</div>
<div class="ssub">猜中 sled 内任意地址 → 顺着 NOP 滑到 shellcode —— 命中率随 sled 长度线性提升</div>`,
    ),
  },
];

export const shellcodeAnim = pack({
  title: "Shellcode基础 — 一段会「旅行」的机器码",
  autoPlay: true,
  steps,
});
