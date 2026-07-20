/* atom49 堆管理原理 — 分步动画
 * 叙事线：chunk 结构 → malloc 分配 → free 入 bin → 合并/consolidate → 利用面提示
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* chunk 通用样式 */
const CHUNK_CSS = `
.chunk { display:flex; flex-direction:column; width:300px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; font-family:monospace; }
.crow { display:flex; align-items:center; height:32px; border-bottom:1px solid #16263f; font-size:12px; }
.crow:last-child { border-bottom:none; }
.cname { width:110px; padding:0 10px; color:${C.dim}; font-size:10px; text-align:right; flex-shrink:0; }
.cval { flex:1; padding:0 12px; }
.c-meta { background:#a855f714; } .c-meta .cval { color:${C.purple}; }
.c-data { background:#00E5FF10; } .c-data .cval { color:${C.cyan}; }
.c-free { background:#FFB30012; } .c-free .cval { color:${C.amber}; }
.hi { color:${C.dim}; font-size:10px; }
.bin { display:flex; align-items:center; gap:6px; font-family:monospace; font-size:12px; }
.bnode { padding:8px 12px; border-radius:8px; border:1px solid ${C.amber}; background:#FFB30012; color:${C.amber}; }
.barr { color:${C.dim}; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "chunk：堆分配的最小单位",
    description:
      "glibc malloc 以 chunk 为单位管理堆内存。每个 chunk 头部是元信息：prev_size（前一个空闲 chunk 的大小）、size（本 chunk 大小，低 3 位复用为标志位 P/M/N）。free 之后，用户数据区的前 16 字节被改写成 fd/bk 指针，用来串入 bin 的双向链表。",
    html: scene(
      CHUNK_CSS,
      `
<div class="stitle">chunk 结构：头部元信息 + 用户数据区</div>
<div class="row" style="align-items:flex-start; gap:56px;">
  <div class="chunk">
    <div class="crow c-meta"><span class="cname">prev_size</span><div class="cval">0x0 <span class="hi">（前一个 chunk 空闲时有效）</span></div></div>
    <div class="crow c-meta"><span class="cname">size | flags</span><div class="cval">0x91 <span class="hi">（0x90 字节 + PREV_INUSE）</span></div></div>
    <div class="crow c-data"><span class="cname">fd / 数据区</span><div class="cval">用户数据从这里开始</div></div>
    <div class="crow c-data"><span class="cname">bk / 数据区</span><div class="cval">…</div></div>
    <div class="crow c-data"><span class="cname">数据区</span><div class="cval">…（共 0x88 字节可用）</div></div>
  </div>
  <div class="col" style="max-width:220px; gap:12px; padding-top:4px;">
    <div class="row"><span class="tag" style="color:${C.purple};">size 低3位</span><span class="hi">P=前块在用 M=mmap 分配 N=非主arena</span></div>
    <div class="row"><span class="tag" style="color:${C.cyan};">malloc 返回</span><span class="hi">指向数据区，不是 chunk 头部</span></div>
    <div class="row"><span class="tag" style="color:${C.amber};">free 后</span><span class="hi">数据区前16字节变成 fd/bk 链表指针</span></div>
  </div>
</div>`,
    ),
  },
  {
    title: "malloc：从 bin 里取 chunk",
    description:
      "申请内存时，malloc 按大小查对应的 bin（fastbins / small bins / unsorted bin）。如果 bin 里有合适的空闲 chunk，就通过 fd 指针把它摘下来返回给用户；找不到才去切割 top chunk 或扩展堆。摘链动作就是改两次指针——这正是后来 unlink 攻击的舞台。",
    html: scene(
      CHUNK_CSS +
      `
.take { animation:kslide 0.5s ease both; border-color:${C.cyan}; color:${C.cyan}; background:#00E5FF14; }
`,
      `
<div class="stitle mono">p = malloc(0x80)</div>
<div class="col" style="gap:16px; align-items:center;">
  <div class="bin">
    <span class="hi" style="margin-right:6px;">small bin[0x90]:</span>
    <span class="bnode">bin 头</span><span class="barr">⇄</span>
    <span class="bnode take">chunk A ← 摘下返回</span><span class="barr">⇄</span>
    <span class="bnode">chunk B</span><span class="barr">⇄</span>
    <span class="bnode">chunk C</span>
  </div>
  <div class="row" style="gap:40px;">
    <div class="panel mono" style="font-size:12px; line-height:1.9;">
      <div style="color:${C.dim};">/* 摘链 */</div>
      <div>B->fd = A->fd;</div>
      <div>A->fd->bk = B;</div>
      <div style="color:${C.cyan};">return A + 0x10; <span class="hi">/* 跳过头部 */</span></div>
    </div>
    <div class="ssub" style="text-align:left; max-width:230px;">chunk A 从双向链表中脱离，标志位 P 保持置位，数据区交给用户使用</div>
  </div>
</div>`,
    ),
  },
  {
    title: "free：chunk 挂回 bin 链表",
    description:
      "free(p) 时，malloc 用 p-0x10 找到 chunk 头，清掉下一个 chunk 的 P 标志，然后把本 chunk 插入对应 bin：fd 指向原链表头，bk 指向 bin 头。此时用户数据区被改写成链表指针——如果程序还留着 p 继续用，就是 UAF 的入口。",
    html: scene(
      CHUNK_CSS +
      `
@keyframes khook { 0%,100%{opacity:0.5;} 50%{opacity:1;} }
.hook { color:${C.amber}; font-size:18px; animation:khook 1.2s ease-in-out infinite; }
`,
      `
<div class="stitle mono">free(p) → chunk 进入 unsorted bin</div>
<div class="row" style="gap:32px; align-items:center;">
  <div class="chunk" style="width:280px;">
    <div class="crow c-meta"><span class="cname">prev_size</span><div class="cval">0x0</div></div>
    <div class="crow c-meta"><span class="cname">size</span><div class="cval">0x91</div></div>
    <div class="crow c-free"><span class="cname">fd</span><div class="cval">→ bin 头（原数据被覆盖）</div></div>
    <div class="crow c-free"><span class="cname">bk</span><div class="cval">→ bin 头</div></div>
    <div class="crow c-data"><span class="cname">剩余数据</span><div class="cval hi">旧内容残留，未被清零</div></div>
  </div>
  <div class="hook">⟶</div>
  <div class="col" style="gap:10px;">
    <div class="bin"><span class="bnode">bin 头</span><span class="barr">⇄</span><span class="bnode">本 chunk</span></div>
    <div class="ssub" style="text-align:left; max-width:230px;">fd/bk 直接写在用户数据区头部；指针 p 在程序里仍然有效但已<span style="color:${C.amber};">悬空（dangling）</span></div>
  </div>
</div>`,
    ),
  },
  {
    title: "合并：相邻空闲 chunk 的 consolidate",
    description:
      "释放时若相邻 chunk 也空闲，malloc 会把它们合并成一个大 chunk，避免堆碎裂。向后合并靠 P 标志判断，向前合并靠 prev_size 找到前块头部。合并前必须先把相邻块从它所在的 bin 链表中摘除——这个 unlink 宏就是经典的利用原语。",
    html: scene(
      CHUNK_CSS +
      `
.merge { animation:kblink 1.2s ease-in-out infinite; color:${C.green}; }
.big { border-color:${C.green}; background:#00C9A710; color:${C.green}; padding:10px 18px; border-radius:10px; border:1px solid; font-family:monospace; font-size:13px; }
`,
      `
<div class="stitle">相邻空闲 chunk 合并为一个</div>
<div class="col" style="align-items:center; gap:14px;">
  <div class="row" style="gap:8px; align-items:center;">
    <div class="chunk" style="width:180px;">
      <div class="crow c-free" style="height:28px;"><div class="cval merge" style="text-align:center;">空闲块 X（0x90）</div></div>
    </div>
    <div class="chunk" style="width:180px;">
      <div class="crow c-free" style="height:28px;"><div class="cval merge" style="text-align:center;">刚 free 的块（0x90）</div></div>
    </div>
    <span class="hi" style="width:120px;">两个块物理相邻，且 X 的 P 位被清零</span>
  </div>
  <div style="color:${C.dim}; font-size:16px;">↓ unlink(X) 后合并</div>
  <div class="big">合并后的大 chunk（0x120）→ 挂入 unsorted bin</div>
  <div class="ssub">unlink 会写 <span class="mono">X->fd->bk = X->bk</span> —— 伪造 fd/bk 就能把任意值写到任意地址</div>
</div>`,
    ),
  },
  {
    title: "利用面：堆元数据是攻击面",
    description:
      "堆管理的所有信任都建立在元信息上：size 决定边界，fd/bk 决定链表，prev_size 决定合并对象。堆溢出可以改写下一个 chunk 的 size 制造重叠分配；伪造 fd/bk 可以让 unlink 写出任意地址。理解这些字段，就是理解 UAF、unlink、堆溢出利用的共同地基。",
    html: scene(
      `
.atk { display:flex; gap:14px; }
.acard { width:210px; border:1px solid ${C.red}55; background:#FF525210; border-radius:12px; padding:12px 14px; }
.acard h5 { font-size:13px; color:${C.red}; margin-bottom:6px; }
.acard p { font-size:11px; color:${C.dim}; line-height:1.6; }
.acard .mono { color:${C.amber}; font-size:11px; }
.hi { color:${C.dim}; font-size:10px; }
`,
      `
<div class="stitle">元信息即攻击面：三个经典入口</div>
<div class="atk">
  <div class="acard"><h5>改写 size</h5><p>堆溢出冲掉下一 chunk 的 size 字段，让 malloc 认为它更大 → chunk 重叠，一次 free 覆盖两块数据</p><div class="mono">overflow → victim->size</div></div>
  <div class="acard"><h5>伪造 fd/bk</h5><p>构造假 chunk 让 unlink 的两次指针回写落到目标地址 → 任意地址写（现代 glibc 有 safe-unlink 校验）</p><div class="mono">fd->bk = bk（回写）</div></div>
  <div class="acard"><h5>残留数据</h5><p>free 不清零数据区，重新 malloc 拿到旧内容 → 信息泄露；配合悬空指针即成 UAF（下一个原子）</p><div class="mono">malloc 返回旧数据</div></div>
</div>
<div class="ssub">后续原子：#50 堆溢出、#51 UAF、#52 Double-Free —— 全部建立在这张 chunk/bin 图上</div>`,
    ),
  },
];

export const heapBasicsAnim = pack({
  title: "堆管理原理 — chunk、bin 链表与元信息攻击面",
  autoPlay: true,
  steps,
});
