/* atom51 Use-After-Free — 分步动画
 * 叙事线：对象分配与指针 → free 后指针悬空 → 堆喷射占位 → 通过旧指针劫持 → 防御
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 内存槽位通用样式 */
const SLOT_CSS = `
.slots { display:flex; gap:10px; font-family:monospace; }
.slot { width:150px; border:1px solid ${C.border}; border-radius:10px; background:${C.panel}; padding:10px 12px; }
.slot .sa { font-size:10px; color:${C.dim}; }
.slot .sv { font-size:12px; margin-top:4px; line-height:1.6; }
.s-live { border-color:${C.cyan}66; } .s-live .sv { color:${C.cyan}; }
.s-free { border-color:${C.amber}66; } .s-free .sv { color:${C.amber}; }
.s-evil { border-color:${C.red}; background:#FF525212; } .s-evil .sv { color:${C.red}; }
.ptrbox { border:1px solid ${C.border}; border-radius:10px; padding:10px 14px; font-family:monospace; font-size:12px; background:${C.panel}; }
.hi { color:${C.dim}; font-size:10px; }
.arrow { color:${C.dim}; font-size:18px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "对象分配：指针指向堆上的家",
    description:
      "程序 new 一个对象，指针 p 保存在栈或全局变量里，指向堆上的对象内存。对象头部通常有 vtable 指针——调用虚函数时，CPU 先读 vtable，再跳到表里的函数地址。这个间接层正是 UAF 劫持的目标。",
    html: scene(
      SLOT_CSS,
      `
<div class="stitle mono">Object* p = new Object();</div>
<div class="row" style="gap:44px; align-items:center;">
  <div class="col" style="gap:8px;">
    <div class="ptrbox"><span style="color:${C.amber};">p</span> = <span class="mono" style="color:${C.cyan};">0x55F0A2C0</span></div>
    <div class="hi" style="text-align:center;">栈上的指针变量</div>
  </div>
  <div class="arrow">⟶</div>
  <div class="col" style="gap:8px;">
    <div class="slots">
      <div class="slot s-live">
        <div class="sa">0x55F0A2C0</div>
        <div class="sv">vtable → 真表<br/>field_a = 1<br/>field_b = 2</div>
      </div>
      <div class="slot"><div class="sa">0x55F0A300</div><div class="sv hi">其他对象</div></div>
      <div class="slot"><div class="sa">0x55F0A340</div><div class="sv hi">空闲区</div></div>
    </div>
    <div class="hi" style="text-align:center;">堆上的对象（vtable 指针在头部）</div>
  </div>
</div>
<div class="ssub">p->run() → 读 *(p) 得到 vtable → 跳 vtable[0] —— 两次间接跳转</div>`,
    ),
  },
  {
    title: "free 之后：内存回收，指针悬空",
    description:
      "delete p 把对象内存还给分配器，chunk 挂进 bin，数据区前几个字节被改写成 fd/bk 链表指针。但指针变量 p 本身没人动——它还指着这块已不属于自己的内存，成为悬空指针（dangling pointer）。此刻读 p 指向的内容，读到的是 bin 链表数据。",
    html: scene(
      SLOT_CSS +
      `
.dangle { animation:kblink 1.1s ease-in-out infinite; color:${C.amber}; }
`,
      `
<div class="stitle mono">delete p; <span style="color:${C.dim}; font-size:13px;">/* 但 p 没有置空 */</span></div>
<div class="row" style="gap:44px; align-items:center;">
  <div class="col" style="gap:8px;">
    <div class="ptrbox dangle" style="border-color:${C.amber};"><span style="color:${C.amber};">p</span> = <span class="mono" style="color:${C.amber};">0x55F0A2C0 ⚠</span></div>
    <div class="hi" style="text-align:center;">悬空指针：值还在，目标已回收</div>
  </div>
  <div class="arrow">✕ ⟶</div>
  <div class="col" style="gap:8px;">
    <div class="slots">
      <div class="slot s-free">
        <div class="sa">0x55F0A2C0（已 free）</div>
        <div class="sv">fd → bin<br/>bk → bin<br/><span class="hi">旧数据残留</span></div>
      </div>
      <div class="slot"><div class="sa">0x55F0A300</div><div class="sv hi">其他对象</div></div>
      <div class="slot"><div class="sa">0x55F0A340</div><div class="sv hi">空闲区</div></div>
    </div>
    <div class="hi" style="text-align:center;">chunk 已入 tcache/fastbin，vtable 被 fd 覆盖</div>
  </div>
</div>
<div class="ssub"><span style="color:${C.amber};">p 读到的"vtable"现在是 fd 指针</span>——再调用 p->run() 就已踏入未定义行为</div>`,
    ),
  },
  {
    title: "堆喷射：让旧槽位住进新对象",
    description:
      "分配器优先复用刚释放的 chunk（tcache 是 LIFO）。攻击者立刻申请大量同尺寸对象并填入受控数据，其中必然有一个落回 0x55F0A2C0。从分配器看这是合法的新对象；从悬空指针 p 看，旧家被陌生人占了，而且家具全是攻击者摆的。",
    html: scene(
      SLOT_CSS +
      `
.spray { animation:kslide 0.45s ease both; }
.spray:nth-child(2) { animation-delay:0.15s; }
.spray:nth-child(3) { animation-delay:0.3s; }
`,
      `
<div class="stitle mono">for (i=0; i&lt;N; i++) spray[i] = new EvilObj(); <span class="hi" style="font-size:11px;">// 同尺寸</span></div>
<div class="row" style="gap:44px; align-items:center;">
  <div class="col" style="gap:8px;">
    <div class="ptrbox" style="border-color:${C.amber};"><span style="color:${C.amber};">p</span> = <span class="mono" style="color:${C.amber};">0x55F0A2C0</span></div>
    <div class="hi" style="text-align:center;">p 对占位一无所知</div>
  </div>
  <div class="arrow">⟶</div>
  <div class="slots">
    <div class="slot s-evil spray">
      <div class="sa">0x55F0A2C0 ← 被占据！</div>
      <div class="sv">"vtable" → 假表<br/>field = 受控值<br/>field = 受控值</div>
    </div>
    <div class="slot s-evil spray"><div class="sa">0x55F0A340</div><div class="sv">EvilObj</div></div>
    <div class="slot s-evil spray"><div class="sa">0x55F0A380</div><div class="sv">EvilObj</div></div>
  </div>
</div>
<div class="ssub">假 vtable 由攻击者在别处布置，表项指向 gadget 或 shellcode —— 只等有人用 p 调函数</div>`,
    ),
  },
  {
    title: "触发：旧指针调用被劫持的虚函数",
    description:
      "程序按原逻辑执行 p->run()：读 p 头部的「vtable」——已是假表地址；跳 vtable[0]——已是攻击者的函数指针。控制流就此易手。浏览器漏洞（DOM 对象 UAF）和内核漏洞的大量 RCE 都走这条路径。",
    html: scene(
      SLOT_CSS +
      `
.rip { border:1px solid ${C.red}; background:#FF525218; border-radius:10px; padding:10px 22px; text-align:center; }
.rip .v { font-size:18px; color:${C.red}; font-weight:700; font-family:monospace; animation:kpulse 1.2s ease-in-out infinite; }
.hij { color:${C.red}; font-size:22px; animation:kflow 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle mono">p->run() <span style="color:${C.dim}; font-size:13px;">// 程序还以为 p 是原来那个对象</span></div>
<div class="row" style="gap:26px; align-items:center;">
  <div class="col mono" style="font-size:12px; gap:6px; align-items:flex-start;">
    <div><span style="color:${C.amber};">p</span> → <span style="color:${C.red};">0x55F0A2C0</span></div>
    <div>*(p) = <span style="color:${C.red};">假 vtable 地址</span></div>
    <div>vtable[0] = <span style="color:${C.red};">攻击者函数指针</span></div>
  </div>
  <div class="hij">⟶</div>
  <div class="rip">
    <div class="hi">RIP</div>
    <div class="v">→ 攻击者代码</div>
    <div class="ssub" style="margin-top:4px;">stack pivot → ROP → shell</div>
  </div>
</div>
<div class="ssub">整个链条没有一次"非法"内存访问 —— 每一步单独看都合法，错在时间顺序</div>`,
    ),
  },
  {
    title: "防御：斩断「释放后仍可用」的链条",
    description:
      "UAF 的成立需要三个条件同时满足：指针悬空、旧槽位被复用、程序再次使用旧指针。防御只需打断任意一环：free 后立即置空让解引用立刻崩溃暴露；隔离堆让不同信任级别的对象不复用同一槽位；编译器的 CFI 校验 vtable 合法性；内存标记工具在调试期抓住第一次非法访问。",
    html: scene(
      `
.def { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:640px; }
.dcard { border:1px solid ${C.green}55; background:#00C9A710; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:13px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.6; }
.dcard .mono { color:${C.text}; font-size:11px; }
`,
      `
<div class="stitle">四环断其一，UAF 即失效</div>
<div class="def">
  <div class="dcard"><h5>free 后置空</h5><p>delete p; p = nullptr; 再次使用立刻空指针崩溃，漏洞从 RCE 降级为可发现的 bug</p><div class="mono">p = nullptr; 或使用智能指针</div></div>
  <div class="dcard"><h5>隔离堆（PartitionAlloc）</h5><p>不同尺寸/类型的对象分池分配，攻击者的 EvilObj 永远落不进受害对象的槽位</p><div class="mono">Chrome PartitionAlloc / Glibc tcache count</div></div>
  <div class="dcard"><h5>CFI / vtable 校验</h5><p>调用虚函数前检查 vtable 是否在合法集合内，假表一跳就被拦下</p><div class="mono">Clang CFI / Microsoft CFG</div></div>
  <div class="dcard"><h5>ASan / MTE 检测</h5><p>AddressSanitizer 给释放区投毒，硬件 MTE 给内存打标签，第一次 use-after-free 即报警</p><div class="mono">-fsanitize=address / ARM MTE</div></div>
</div>`,
    ),
  },
];

export const uafAnim = pack({
  title: "Use-After-Free — 悬空指针与堆喷射劫持",
  autoPlay: true,
  steps,
});
