/* atom40 DLL注入原理 — 分步动画
 * 叙事线：进程地址空间隔离 → OpenProcess 拿句柄 → VirtualAllocEx + WriteProcessMemory 写路径 → CreateRemoteThread 调 LoadLibrary → 影响与检测
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 双进程空间通用样式 */
const PROC_CSS = `
.space { display:flex; gap:44px; align-items:flex-start; }
.proc { width:270px; border:1px solid ${C.border}; border-radius:12px; overflow:hidden; }
.phead { padding:8px 14px; font-size:12px; font-weight:700; border-bottom:1px solid #16263f; display:flex; justify-content:space-between; align-items:center; }
.pbody { display:flex; flex-direction:column; font-family:monospace; font-size:11px; }
.pcell { padding:8px 14px; border-bottom:1px dashed #16263f; color:${C.dim}; display:flex; justify-content:space-between; }
.pcell:last-child { border-bottom:none; }
.pcell.hot { color:${C.cyan}; background:#00E5FF08; }
.pcell.evil { color:${C.red}; background:#FF525210; }
.hi { color:${C.dim}; font-size:10px; }
.wall { display:flex; flex-direction:column; align-items:center; gap:6px; padding-top:70px; }
.wallbar { width:2px; height:120px; background:repeating-linear-gradient(${C.amber} 0 6px, transparent 6px 12px); }
.walltxt { font-size:10px; color:${C.amber}; writing-mode:vertical-rl; letter-spacing:3px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "前提：进程间的地址空间隔离",
    description:
      "每个进程有独立的虚拟地址空间：A 进程的 0x400000 和 B 进程的 0x400000 是两块完全不同的物理内存。普通指针跨进程毫无意义——想让别人替你加载一个 DLL，必须用操作系统开的\"后门\"：进程间 API。",
    html: scene(
      PROC_CSS,
      `
<div class="stitle">同一地址，两个世界</div>
<div class="space">
  <div class="proc">
    <div class="phead" style="color:${C.cyan};">进程 A（注入器）<span class="hi">PID 3100</span></div>
    <div class="pbody">
      <div class="pcell hot"><span>0x400000 自己的代码</span><span></span></div>
      <div class="pcell"><span>0x100000 自己的数据</span><span></span></div>
    </div>
  </div>
  <div class="wall"><div class="wallbar"></div><div class="walltxt">隔离墙</div></div>
  <div class="proc">
    <div class="phead" style="color:${C.green};">进程 B（目标）<span class="hi">PID 4200</span></div>
    <div class="pbody">
      <div class="pcell hot"><span>0x400000 B 的代码</span><span></span></div>
      <div class="pcell"><span>0x100000 B 的数据</span><span></span></div>
    </div>
  </div>
</div>
<div class="ssub">A 手里的指针指不进 B 的空间 —— 必须借内核 API 跨越这堵墙</div>`,
    ),
  },
  {
    title: "第一步：OpenProcess 拿到句柄",
    description:
      "OpenProcess(目标PID, PROCESS_ALL_ACCESS) 向内核申请一个代表目标进程的句柄。句柄是跨进程操作的\"钥匙\"——之后的分配内存、写数据、建线程都以它为凭据。权限不足或目标有保护（如 PPL）时，这一步就会失败。",
    html: scene(
      `
.apirow { display:flex; align-items:center; gap:14px; }
.apibox { padding:10px 18px; border-radius:10px; border:1px solid ${C.amber}; background:#FFB30010; font-family:monospace; font-size:13px; color:${C.amber}; }
.handle { padding:8px 16px; border-radius:10px; border:1px solid ${C.green}; background:#00C9A710; font-family:monospace; font-size:12px; color:${C.green}; animation:kpulse 1.4s ease-in-out infinite; }
`,
      `
<div class="stitle">先领钥匙：句柄 = 内核授权的跨进程通行证</div>
<div class="apirow">
  <div class="apibox">OpenProcess(4200, ALL_ACCESS)</div>
  <div style="color:${C.dim}; font-size:20px;">→</div>
  <div class="handle">hProcess = 0x9C ✓</div>
</div>
<div class="row" style="gap:14px;">
  <span class="tag" style="color:${C.green};">成功条件</span>
  <span class="hi">权限足够 · 目标无 PPL/反注入保护 · SeDebugPrivilege（跨用户时）</span>
</div>
<div class="row" style="gap:14px;">
  <span class="tag" style="color:${C.red};">常见失败</span>
  <span class="hi">ERROR_ACCESS_DENIED —— 多数杀软进程、系统关键进程会在这里挡住你</span>
</div>
<div class="ssub">之后所有操作都带着 hProcess —— 它告诉内核"我要动的是哪个进程"</div>`,
    ),
  },
  {
    title: "第二步：把 DLL 路径写进目标内存",
    description:
      "VirtualAllocEx 在 B 的地址空间里申请一块可读写内存，WriteProcessMemory 把 DLL 的完整路径字符串写过去。注意：字符串必须在 B 的空间里，因为下一步 LoadLibrary 是在 B 内部执行的，它读不到 A 的内存。",
    html: scene(
      PROC_CSS +
      `
.xarrow { display:flex; flex-direction:column; align-items:center; gap:4px; padding-top:64px; animation:kslide 0.8s ease both; }
.xarrow .ln { font-size:22px; color:${C.amber}; }
.xarrow .lb { font-size:10px; color:${C.amber}; font-family:monospace; white-space:nowrap; }
`,
      `
<div class="stitle">跨进程投递：路径字符串必须落在 B 的地盘上</div>
<div class="space">
  <div class="proc">
    <div class="phead" style="color:${C.cyan};">进程 A（注入器）</div>
    <div class="pbody">
      <div class="pcell hot"><span>buf = "C:\\evil.dll"</span><span></span></div>
      <div class="pcell"><span class="hi" style="font-family:monospace;">VirtualAllocEx(hProcess, 0x5000)</span><span></span></div>
    </div>
  </div>
  <div class="xarrow">
    <div class="lb">WriteProcessMemory →</div>
    <div class="ln">═══════▶</div>
    <div class="lb">"C:\\evil.dll"（16 字节）</div>
  </div>
  <div class="proc">
    <div class="phead" style="color:${C.green};">进程 B（目标）</div>
    <div class="pbody">
      <div class="pcell hot"><span>0x400000 B 的代码</span><span></span></div>
      <div class="pcell evil"><span>0x5000 新分配内存</span><span>"C:\\evil.dll\0"</span></div>
    </div>
  </div>
</div>
<div class="ssub">写入的是 B 的 0x5000 —— 接下来 B 里的线程将从这个地址取参数</div>`,
    ),
  },
  {
    title: "第三步：远程线程替它调 LoadLibrary",
    description:
      "CreateRemoteThread 在 B 里创建一个新线程，起始地址设为 LoadLibraryA，参数指向刚写入的 DLL 路径。B 自己\"主动\"调用了 LoadLibrary——DLL 被加载进 B 的地址空间，DllMain 立即在 B 的上下文中执行。注入完成。",
    html: scene(
      PROC_CSS +
      `
.thr { padding-top:36px; display:flex; flex-direction:column; align-items:center; gap:6px; }
.thr .ln { font-size:22px; color:${C.red}; animation:kblink 1.2s ease-in-out infinite; }
.thr .lb { font-size:10px; color:${C.red}; font-family:monospace; text-align:center; }
`,
      `
<div class="stitle">借刀执行：让 B 自己喊出 LoadLibrary</div>
<div class="space">
  <div class="proc">
    <div class="phead" style="color:${C.cyan};">进程 A（注入器）</div>
    <div class="pbody">
      <div class="pcell hot"><span class="hi" style="font-family:monospace;">CreateRemoteThread(</span><span></span></div>
      <div class="pcell"><span class="hi" style="font-family:monospace;">&nbsp;&nbsp;hProcess, LoadLibraryA,</span><span></span></div>
      <div class="pcell"><span class="hi" style="font-family:monospace;">&nbsp;&nbsp;0x5000)</span><span></span></div>
    </div>
  </div>
  <div class="thr">
    <div class="lb">新线程在 B 内诞生<br/>EIP = LoadLibraryA<br/>参数 = 0x5000</div>
    <div class="ln">═══════▶</div>
  </div>
  <div class="proc">
    <div class="phead" style="color:${C.green};">进程 B（目标）</div>
    <div class="pbody">
      <div class="pcell hot"><span>0x400000 B 的代码</span><span></span></div>
      <div class="pcell"><span>0x5000 "C:\\evil.dll"</span><span></span></div>
      <div class="pcell evil"><span>0x76000000 evil.dll 已加载！</span><span>DllMain 执行中</span></div>
    </div>
  </div>
</div>
<div class="ssub">从 B 的视角看，是它自己的线程加载了一个 DLL —— 没有"外人"动过它的代码</div>`,
    ),
  },
  {
    title: "影响与检测",
    description:
      "DLL 进入目标进程后，与其共享全部权限：可以 Hook API、读内存、窃数据、拦截输入。检测方从三个方向找它：枚举模块列表发现无签名/路径可疑的 DLL；监控跨进程 API 调用序列（OpenProcess+VirtualAllocEx+WriteProcessMemory+CreateRemoteThread 是经典指纹）；检查远程线程的起始地址。",
    html: scene(
      `
.two { display:flex; gap:16px; align-items:stretch; }
.colcard { width:250px; border-radius:12px; padding:13px 15px; border:1px solid ${C.border}; background:${C.panel}; }
.colcard h5 { font-size:13px; margin-bottom:8px; }
.colcard ul { font-size:11px; color:${C.dim}; line-height:1.85; }
.bad h5 { color:${C.red}; } .good h5 { color:${C.green}; }
.fp { font-family:monospace; font-size:11px; padding:8px 14px; border:1px dashed ${C.amber}; border-radius:10px; color:${C.amber}; }
`,
      `
<div class="stitle">住进去之后能做什么，又如何被抓住</div>
<div class="two">
  <div class="colcard bad"><h5>攻击者获得</h5>
    <ul>· 与宿主同等权限（读密码、抓屏幕）<br/>· API Hook：拦截目标的关键调用<br/>· 借宿主白进程身份绕过防火墙<br/>· 代码寄生：无独立进程，任务管理器看不见</ul>
  </div>
  <div class="colcard good"><h5>检测方视角</h5>
    <ul>· 枚举模块：无签名、临时路径的 DLL<br/>· 内存扫描：RWX 属性的可疑私有内存<br/>· 线程溯源：起始地址不在任何已知模块内</ul>
  </div>
</div>
<div class="fp">行为指纹：OpenProcess → VirtualAllocEx → WriteProcessMemory → CreateRemoteThread</div>
<div class="ssub">四连 API 序列是最经典的注入特征 —— EDR 盯着这一串，而非单个调用</div>`,
    ),
  },
];

export const dllInjectionAnim = pack({
  title: "DLL注入原理 — 借远程线程把代码送进别人的进程",
  autoPlay: true,
  steps,
});
