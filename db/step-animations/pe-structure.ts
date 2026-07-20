/* atom17 PE文件结构 — 分步动画
 * 叙事线：PE 整体地图 → DOS Header 与 e_lfanew → 区段表映射各区段 → 加载时 RVA→VA → 逆向中的实用定位
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* PE 文件纵向区块图通用样式 */
const PE_CSS = `
.pe { display:flex; flex-direction:column; width:340px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.blk { display:flex; align-items:center; gap:10px; padding:8px 12px; border-bottom:1px solid #16263f; font-size:12px; font-family:monospace; position:relative; }
.blk:last-child { border-bottom:none; }
.blk .off { width:64px; font-size:10px; color:${C.dim}; text-align:right; flex-shrink:0; }
.b-dos { background:#a855f712; } .b-dos .nm { color:${C.purple}; }
.b-pe { background:#FFB30012; } .b-pe .nm { color:${C.amber}; }
.b-fh { background:#4A9EFF10; } .b-fh .nm { color:${C.blue}; }
.b-oh { background:#4A9EFF18; } .b-oh .nm { color:${C.blue}; }
.b-st { background:#00C9A710; } .b-st .nm { color:${C.green}; }
.b-sec { background:#00E5FF10; } .b-sec .nm { color:${C.cyan}; }
.nm { font-weight:700; }
.hi { color:${C.dim}; font-size:10px; }
.gap { height:22px; display:flex; align-items:center; justify-content:center; color:${C.dim}; font-size:10px; letter-spacing:2px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "PE 文件的整体地图",
    description:
      "一个 PE 文件从文件头到数据区依次是：DOS Header、PE Signature、File Header、Optional Header、Section Table，然后是各区段的真实数据。逆向分析的第一步，就是在这张地图上找到要找的结构。",
    html: scene(
      PE_CSS,
      `
<div class="stitle">PE 文件布局：从 0 偏移开始的一张地图</div>
<div class="pe">
  <div class="blk b-dos"><span class="off">0x00</span><div><span class="nm">DOS Header</span> <span class="hi">(64B, "MZ")</span></div></div>
  <div class="blk b-dos"><span class="off">0x40</span><div><span class="nm">DOS Stub</span> <span class="hi">(兼容 MS-DOS 的小程序)</span></div></div>
  <div class="blk b-pe"><span class="off">e_lfanew</span><div><span class="nm">PE Signature</span> <span class="hi">"PE\\0\\0"</span></div></div>
  <div class="blk b-fh"><span class="off">+0x04</span><div><span class="nm">File Header</span> <span class="hi">(20B: 机器类型/区段数/时间戳)</span></div></div>
  <div class="blk b-oh"><span class="off">+0x18</span><div><span class="nm">Optional Header</span> <span class="hi">(入口点/ImageBase/数据目录)</span></div></div>
  <div class="blk b-st"><span class="off">+0xF8</span><div><span class="nm">Section Table</span> <span class="hi">(每个区段 40B 的描述)</span></div></div>
  <div class="blk b-sec"><span class="off">0x400+</span><div><span class="nm">.text / .data / .rdata …</span> <span class="hi">区段真实数据</span></div></div>
</div>
<div class="ssub">前 5 块是"目录"，区段才是"正文" —— 所有结构都靠偏移互相指认</div>`,
    ),
  },
  {
    title: "DOS Header 与 e_lfanew",
    description:
      "文件开头的 'MZ' 签名只是历史遗产。DOS Header 中真正有用的字段是 0x3C 处的 e_lfanew：它保存 PE Signature 的文件偏移。解析器读取它，跳到那里验证 'PE\\0\\0' 签名，才开始解析真正的 PE 头。",
    html: scene(
      PE_CSS +
      `
.hl { box-shadow:0 0 0 1px ${C.amber}; animation:kblink 1.4s ease-in-out infinite; color:${C.amber}; border-radius:4px; }
.arrow { color:${C.amber}; font-size:20px; animation:kslide 0.6s ease both; }
.field { display:flex; justify-content:space-between; font-family:monospace; font-size:11px; padding:5px 10px; border-bottom:1px solid #16263f; }
.field:last-child { border-bottom:none; }
.field .fv { color:${C.cyan}; }
.field .fv.hot { color:${C.amber}; font-weight:700; }
`,
      `
<div class="stitle">e_lfanew：通往真正 PE 头的指针</div>
<div class="row" style="align-items:center; gap:26px;">
  <div class="col" style="gap:6px;">
    <div class="panel" style="width:270px; padding:8px 0;">
      <div class="field"><span style="color:${C.dim};">0x00 e_magic</span><span class="fv">4D 5A ("MZ")</span></div>
      <div class="field"><span style="color:${C.dim};">0x02 …</span><span class="fv" style="color:${C.dim};">（多为遗留字段）</span></div>
      <div class="field hl" style="margin:2px 6px;"><span style="color:${C.amber};">0x3C e_lfanew</span><span class="fv hot">= 0x000000F8</span></div>
    </div>
    <div class="hi">IMAGE_DOS_HEADER（64 字节）</div>
  </div>
  <div class="arrow">⟶</div>
  <div class="col" style="gap:6px;">
    <div class="panel" style="width:230px; padding:8px 0;">
      <div class="field"><span style="color:${C.dim};">0xF8 Signature</span><span class="fv" style="color:${C.amber}; font-weight:700;">50 45 00 00 ("PE\\0\\0")</span></div>
      <div class="field"><span style="color:${C.dim};">0xFC …</span><span class="fv">File Header 开始</span></div>
    </div>
    <div class="hi">校验 "PE\\0\\0" 后才按 PE 解析</div>
  </div>
</div>
<div class="ssub">e_lfanew 让 PE 头不必固定在 0x40 —— 解析器永远先读 0x3C，再跳过去</div>`,
    ),
  },
  {
    title: "Section Table：区段的索引",
    description:
      "Section Table 是区段描述符的数组，每项 40 字节，记录区段名、虚拟大小、RVA、文件偏移和属性标志。加载器和调试器都靠它把文件里的字节对应到内存中的位置。.text 可执行，.data 可写，.rdata 只读。",
    html: scene(
      `
.stbl { display:flex; flex-direction:column; width:520px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:11px; }
.srow { display:flex; border-bottom:1px solid #16263f; }
.srow:last-child { border-bottom:none; }
.srow.head { background:#1E3A5F33; color:${C.dim}; font-size:10px; }
.srow > div { padding:6px 10px; }
.c1 { width:80px; } .c2 { width:110px; } .c3 { width:110px; } .c4 { width:110px; } .c5 { flex:1; }
.n-text { color:${C.cyan}; } .n-data { color:${C.amber}; } .n-rdata { color:${C.green}; } .n-rsrc { color:${C.purple}; }
.attr { font-size:10px; padding:1px 7px; border-radius:99px; border:1px solid currentColor; }
`,
      `
<div class="stitle">Section Table：每项 40 字节，描述一个区段</div>
<div class="stbl">
  <div class="srow head"><div class="c1">Name</div><div class="c2">VirtualSize</div><div class="c3">RVA</div><div class="c4">RawOffset</div><div class="c5">属性</div></div>
  <div class="srow"><div class="c1 n-text">.text</div><div class="c2" style="color:${C.text};">0x0003A600</div><div class="c3" style="color:${C.text};">0x00001000</div><div class="c4" style="color:${C.text};">0x00000400</div><div class="c5"><span class="attr" style="color:${C.cyan};">代码 可执行</span></div></div>
  <div class="srow"><div class="c1 n-rdata">.rdata</div><div class="c2" style="color:${C.text};">0x0000F200</div><div class="c3" style="color:${C.text};">0x0003B000</div><div class="c4" style="color:${C.text};">0x0003AA00</div><div class="c5"><span class="attr" style="color:${C.green};">只读数据/导入表</span></div></div>
  <div class="srow"><div class="c1 n-data">.data</div><div class="c2" style="color:${C.text};">0x00003400</div><div class="c3" style="color:${C.text};">0x0004B000</div><div class="c4" style="color:${C.text};">0x00049C00</div><div class="c5"><span class="attr" style="color:${C.amber};">全局变量 可写</span></div></div>
  <div class="srow"><div class="c1 n-rsrc">.rsrc</div><div class="c2" style="color:${C.text};">0x0000A800</div><div class="c3" style="color:${C.text};">0x0004F000</div><div class="c4" style="color:${C.text};">0x0004D000</div><div class="c5"><span class="attr" style="color:${C.purple};">图标/资源</span></div></div>
</div>
<div class="ssub">RVA = 区段加载后相对 ImageBase 的偏移；RawOffset = 在文件里的偏移</div>`,
    ),
  },
  {
    title: "加载：文件偏移到内存地址",
    description:
      "PE 加载器按 ImageBase + RVA 把各区段映射进内存，并按 SectionAlignment（通常 0x1000）对齐。文件中连续的区段在内存里会被拉开间距。因此同一份代码有文件偏移和虚拟地址两套坐标，逆向时必须会换算：VA = ImageBase + RVA。",
    html: scene(
      `
.side { display:flex; flex-direction:column; width:280px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:11px; }
.mrow2 { display:flex; justify-content:space-between; padding:7px 12px; border-bottom:1px solid #16263f; }
.mrow2:last-child { border-bottom:none; }
.pad2 { padding:7px 12px; color:${C.dim}; font-size:10px; text-align:center; border-bottom:1px dashed #16263f; background:#0d1a2e; }
.lbl { font-size:11px; color:${C.dim}; letter-spacing:1px; }
.va { color:${C.amber}; } .off2 { color:${C.cyan}; }
.map-arr { color:${C.green}; font-size:22px; animation:kflow 1.4s ease-in-out infinite; }
`,
      `
<div class="stitle">加载映射：<span class="mono va">VA = ImageBase(0x400000) + RVA</span></div>
<div class="row" style="align-items:center; gap:30px;">
  <div class="col" style="gap:6px; align-items:center;">
    <div class="lbl">磁盘上的文件</div>
    <div class="side">
      <div class="mrow2"><span style="color:${C.purple};">PE 头</span><span class="off2">0x0000</span></div>
      <div class="mrow2"><span style="color:${C.cyan};">.text</span><span class="off2">0x0400</span></div>
      <div class="mrow2"><span style="color:${C.green};">.rdata</span><span class="off2">0x3AA00</span></div>
      <div class="mrow2"><span style="color:${C.amber};">.data</span><span class="off2">0x49C00</span></div>
    </div>
  </div>
  <div class="map-arr">⟶</div>
  <div class="col" style="gap:6px; align-items:center;">
    <div class="lbl">加载后的进程内存</div>
    <div class="side">
      <div class="mrow2"><span style="color:${C.purple};">PE 头</span><span class="va">0x400000</span></div>
      <div class="mrow2"><span style="color:${C.cyan};">.text</span><span class="va">0x401000</span></div>
      <div class="pad2">（对齐填充至 0x1000 倍数）</div>
      <div class="mrow2"><span style="color:${C.green};">.rdata</span><span class="va">0x43B000</span></div>
      <div class="pad2">（对齐填充）</div>
      <div class="mrow2"><span style="color:${C.amber};">.data</span><span class="va">0x44B000</span></div>
    </div>
  </div>
</div>
<div class="ssub">文件里紧凑排列，内存里按 0x1000 对齐拉开 —— 同一字节，两套坐标</div>`,
    ),
  },
  {
    title: "逆向实战：OEP 与导入表",
    description:
      "Optional Header 的 AddressOfEntryPoint 给出程序入口 RVA，加上 ImageBase 就是调试器里的 OEP。数据目录表（Data Directory）第 1 项指向导入表：解析它就能列出程序调用了哪些 DLL 的哪些 API——这是静态分析最快建立行为画像的方法。",
    html: scene(
      `
.oep { display:flex; align-items:center; gap:8px; font-family:monospace; font-size:13px; }
.oep .bx { padding:8px 14px; border-radius:8px; border:1px solid ${C.border}; background:${C.panel}; }
.oep .bx.hot { border-color:${C.red}; color:${C.red}; animation:kpulse 1.4s ease-in-out infinite; }
.oep .op { color:${C.dim}; font-size:18px; }
.iat { display:flex; flex-direction:column; width:330px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:11px; }
.irow { display:flex; justify-content:space-between; padding:6px 12px; border-bottom:1px solid #16263f; }
.irow:last-child { border-bottom:none; }
`,
      `
<div class="stitle">两个最有用的结构：入口点 与 导入表</div>
<div class="col" style="gap:16px; align-items:center;">
  <div class="oep">
    <span class="bx" style="color:${C.cyan};">AddressOfEntryPoint RVA 0x12A0</span>
    <span class="op">+</span>
    <span class="bx" style="color:${C.amber};">ImageBase 0x400000</span>
    <span class="op">=</span>
    <span class="bx hot">OEP 0x4012A0</span>
  </div>
  <div class="row" style="gap:22px; align-items:flex-start;">
    <div class="col" style="gap:6px;">
      <div class="iat">
        <div class="irow"><span style="color:${C.purple};">KERNEL32.dll</span><span style="color:${C.cyan};">CreateFileA / ReadFile</span></div>
        <div class="irow"><span style="color:${C.purple};">WS2_32.dll</span><span style="color:${C.cyan};">connect / send</span></div>
        <div class="irow"><span style="color:${C.purple};">ADVAPI32.dll</span><span style="color:${C.cyan};">RegSetValueExA</span></div>
      </div>
      <div class="hi">导入表：程序要用到的外部 API 清单</div>
    </div>
    <div class="ssub" style="text-align:left; max-width:250px;">
      看到 <span style="color:${C.cyan};">connect + send</span> → 疑似联网<br/>
      看到 <span style="color:${C.cyan};">RegSetValueExA</span> → 疑似写注册表自启<br/><br/>
      逆向顺序：先看导入表猜行为，再从 OEP 跟代码验证
    </div>
  </div>
</div>`,
    ),
  },
];

export const peStructureAnim = pack({
  title: "PE文件结构 — 从文件头到内存映射的完整地图",
  autoPlay: true,
  steps,
});
