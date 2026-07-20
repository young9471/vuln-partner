/* atom31 壳的基本原理 — 分步动画
 * 叙事线：原程序结构 → 加壳后的结构 → 运行时装载（壳先跑→解压→跳 OEP）→ 脱壳思路 → 常见壳类型
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 程序区块图通用样式 */
const BOX_CSS = `
.prog { display:flex; flex-direction:column; width:300px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; font-size:12px; }
.pb { padding:10px 14px; border-bottom:1px solid #16263f; display:flex; justify-content:space-between; align-items:center; }
.pb:last-child { border-bottom:none; }
.pb .sub { font-size:10px; color:${C.dim}; }
.p-hdr { background:#a855f710; color:${C.purple}; }
.p-text { background:#00E5FF10; color:${C.cyan}; }
.p-data { background:#FFB30010; color:${C.amber}; }
.p-shell { background:#FF525214; color:${C.red}; }
.p-pack { background:#FF525208; color:${C.dim}; }
.hi { color:${C.dim}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "原程序：代码明文可见",
    description:
      "加壳前，PE 文件的 .text 区段就是真实代码，入口点（OEP）直接指向程序自身的起始逻辑。反汇编器一打开就能看到全部指令，字符串、导入表也都裸露在外。",
    html: scene(
      BOX_CSS,
      `
<div class="stitle">加壳前：一切摊开在阳光下</div>
<div class="prog">
  <div class="pb p-hdr"><span>PE 头</span><span class="sub">EntryPoint → 0x4012A0 (OEP)</span></div>
  <div class="pb p-text"><span>.text 真实代码</span><span class="sub">55 8B EC … 明文指令</span></div>
  <div class="pb p-text"><span>.rdata 导入表/字符串</span><span class="sub">API 清单可见</span></div>
  <div class="pb p-data"><span>.data 全局数据</span><span class="sub"></span></div>
</div>
<div class="ssub">IDA 直接出完整反汇编 —— 对分析者零门槛，对作者零保护</div>`,
    ),
  },
  {
    title: "加壳后：代码被藏进数据里",
    description:
      "加壳工具把原区段压缩/加密成一堆看不出意义的数据，再在文件里加一段壳代码（stub），并把 PE 头的 EntryPoint 改指到壳代码。磁盘上的文件里已经找不到原始指令——它只剩一段壳和一团密文。",
    html: scene(
      BOX_CSS +
      `
.ep { position:relative; }
.epmark { position:absolute; left:-8px; top:50%; transform:translate(-100%,-50%); font-size:11px; color:${C.red}; font-family:monospace; animation:kpulse 1.2s ease-in-out infinite; white-space:nowrap; }
.scramble { letter-spacing:2px; color:${C.dim}; font-size:11px; }
`,
      `
<div class="stitle">加壳后：入口被壳接管，代码变成密文</div>
<div class="prog ep">
  <div class="pb p-hdr"><span>PE 头</span><span class="sub" style="color:${C.red};">EntryPoint → 壳代码！（已改写）</span></div>
  <div class="pb p-shell"><span>壳代码 stub</span><span class="sub">解压/解密 + 跳 OEP</span><span class="epmark">← 新入口</span></div>
  <div class="pb p-pack"><span>原 .text（压缩+加密）</span><span class="scramble">A7 F3 09 D4 6B …</span></div>
  <div class="pb p-pack"><span>原 .rdata/.data（密文）</span><span class="scramble">E1 5C B8 02 9F …</span></div>
</div>
<div class="ssub">反汇编只能看到壳的几百行代码；导入表也常被破坏/重建，只剩 LoadLibrary 等少量 API</div>`,
    ),
  },
  {
    title: "运行时：壳先执行，再还回原程序",
    description:
      "程序启动后，壳代码接管：先保存现场（pushad），在内存中解密/解压出原始区段，修复导入表（IAT），恢复现场，最后一条 jmp 跳到 OEP。这一刻起内存里的程序和加壳前几乎一样——壳只在启动时存在。",
    html: scene(
      `
.rf { display:flex; flex-direction:column; gap:8px; width:520px; }
.rstep { display:flex; align-items:center; gap:12px; padding:9px 14px; border:1px solid ${C.border}; border-radius:10px; background:${C.panel}; font-size:12px; font-family:monospace; animation:kslide 0.6s ease both; }
.rstep .no { width:24px; height:24px; border-radius:50%; border:1px solid currentColor; display:flex; align-items:center; justify-content:center; font-size:11px; flex-shrink:0; }
.rstep.s1 { color:${C.red}; } .rstep.s2 { color:${C.amber}; } .rstep.s3 { color:${C.blue}; }
.rstep.s4 { color:${C.purple}; } .rstep.s5 { color:${C.green}; border-color:${C.green}; }
.rstep .note { color:${C.dim}; font-size:10px; margin-left:auto; }
`,
      `
<div class="stitle">启动瞬间：壳的五步交接仪式</div>
<div class="rf">
  <div class="rstep s1"><span class="no">1</span><span>pushad —— 壳保存所有寄存器现场</span><span class="note">保护原程序环境</span></div>
  <div class="rstep s2"><span class="no">2</span><span>解压/解密原区段 → 写回内存</span><span class="note">密文变回明文指令</span></div>
  <div class="rstep s3"><span class="no">3</span><span>重建 IAT：逐个解析 API 地址填入</span><span class="note">导入表复活</span></div>
  <div class="rstep s4"><span class="no">4</span><span>popad —— 恢复寄存器现场</span><span class="note"></span></div>
  <div class="rstep s5"><span class="no">5</span><span>jmp 0x4012A0 —— 跳向 OEP，原程序苏醒</span><span class="note">▶ 壳的使命结束</span></div>
</div>
<div class="ssub">关键洞察：跳到 OEP 之后，内存中躺着的就是完整的原始程序</div>`,
    ),
  },
  {
    title: "脱壳：dump 内存 + 修 IAT",
    description:
      "既然壳解压完会把原程序留在内存里，脱壳的标准动作就是：在跳到 OEP 的那一刻让程序停下（ESP 定律 / 内存断点），把内存 dump 成文件，再用 Scylla 等工具按运行时的真实 IAT 修复导入表，并把入口点改回 OEP。",
    html: scene(
      `
.unpk { display:flex; align-items:center; gap:12px; }
.unode { width:150px; text-align:center; padding:11px 8px; border:1px solid ${C.border}; border-radius:12px; background:${C.panel}; }
.unode h6 { font-size:12px; margin-bottom:4px; }
.unode p { font-size:10px; color:${C.dim}; line-height:1.5; }
.unode.u1 h6 { color:${C.amber}; } .unode.u2 h6 { color:${C.cyan}; } .unode.u3 h6 { color:${C.green}; }
.uarr { color:${C.green}; font-size:18px; }
`,
      `
<div class="stitle">脱壳三件套：等壳跑完，把现场抄走</div>
<div class="unpk">
  <div class="unode u1"><h6>① 找到 OEP</h6><p>pushad 后对 ESP 下硬件访问断点，popad 即暴露附近的大跳</p></div>
  <div class="uarr">→</div>
  <div class="unode u2"><h6>② 内存 dump</h6><p>停在 OEP，把进程内存中的区段完整存成文件</p></div>
  <div class="uarr">→</div>
  <div class="unode u3"><h6>③ 修复 IAT</h6><p>Scylla 扫描真实导入表，重建后入口改回 OEP</p></div>
</div>
<div class="panel" style="font-family:monospace; font-size:11px; color:${C.dim};">
  <span style="color:${C.green};">结果：</span>得到一个无壳的 PE —— 可直接拖进 IDA 分析，就像它从未被加壳
</div>
<div class="ssub">口诀：壳负责"藏"，脱壳负责"等它自己解开"</div>`,
    ),
  },
  {
    title: "壳的家族：从压缩到虚拟化",
    description:
      "按保护强度分三代：压缩壳（UPX、ASPack）只为缩小体积，脱壳最容易；加密壳（ASProtect、Themida 早期）加反调试、多态解密；虚拟机壳（VMProtect、Themida）把原指令翻译成自定义字节码在私有虚拟机上跑——分析者面对的是一种全新的指令集。",
    html: scene(
      `
.fam { display:flex; gap:14px; }
.fcard { width:190px; border-radius:12px; padding:13px 15px; border:1px solid ${C.border}; background:${C.panel}; }
.fcard h5 { font-size:13px; margin-bottom:6px; }
.fcard p { font-size:11px; color:${C.dim}; line-height:1.65; }
.fcard .lv { font-size:10px; margin-top:8px; }
.f1 h5 { color:${C.green}; } .f2 h5 { color:${C.amber}; } .f3 h5 { color:${C.red}; }
.meter { height:6px; border-radius:99px; background:#16263f; margin-top:10px; overflow:hidden; }
.meter i { display:block; height:100%; border-radius:99px; }
`,
      `
<div class="stitle">三代壳：保护强度逐级加码</div>
<div class="fam">
  <div class="fcard f1"><h5>压缩壳</h5><p>UPX / ASPack<br/>只做压缩，无对抗<br/>UPX -d 一键还原</p><div class="meter"><i style="width:30%; background:${C.green};"></i></div><div class="lv" style="color:${C.green};">脱壳难度 ★</div></div>
  <div class="fcard f2"><h5>加密壳</h5><p>ASProtect / Armadillo<br/>多层加密 + 反调试 + 反 dump<br/>需手工对抗技巧</p><div class="meter"><i style="width:65%; background:${C.amber};"></i></div><div class="lv" style="color:${C.amber};">脱壳难度 ★★★</div></div>
  <div class="fcard f3"><h5>虚拟机壳</h5><p>VMProtect / Themida<br/>原指令 → 私有字节码<br/>要先逆向虚拟机本身</p><div class="meter"><i style="width:95%; background:${C.red};"></i></div><div class="lv" style="color:${C.red};">脱壳难度 ★★★★★</div></div>
</div>
<div class="ssub">识别壳类型是第一步：PEiD / DIE 查区段名与特征，决定后续用哪套战术</div>`,
    ),
  },
];

export const packerAnim = pack({
  title: "壳的基本原理 — 把程序藏起来，再在运行时解开",
  autoPlay: true,
  steps,
});
