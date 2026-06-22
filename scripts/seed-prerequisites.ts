import mysql from "mysql2/promise";

// ────────────────────────────────────────────────────────────
// Seed script: prerequisite relationships + HTML animations
// Database: mysql://root:demo123@localhost:3306/vuln_partner
// Run: npx tsx scripts/seed-prerequisites.ts
// ────────────────────────────────────────────────────────────

const DB_URL = "mysql://root:demo123@localhost:3306/vuln_partner";

// ── Prerequisite chains ──
// Each entry: [atom_id, [prerequisite_ids]]
// NOTE: Atoms NOT listed here have NO prerequisites (free entry points)
// Design: only CORE conceptual dependencies are kept, everything else is free
const prerequisites: [number, number[]][] = [
  // ── Domain 1: 基础知识 ──
  // Only CPU→Assembly as a core chain
  [5, [1]], [6, [5]],
  // OS→Memory management
  [11, [10]], [12, [11]],
  // Compiler→Executable format
  [17, [14]], [18, [14]],

  // ── Domain 2: 逆向技术 ──
  // Static→Dynamic→Unpacking core chain
  [26, [21]], [31, [26]],
  // Anti-debug builds on dynamic
  [36, [26]],
  // Injection builds on OS + dynamic
  [40, [10, 26]],

  // ── Domain 3: 漏洞分析 ──
  // Stack overflow→Exploitation core chain
  [55, [45]], [56, [55]],
  // Heap overflow→UAF
  [51, [49]],
  // Shellcode builds on exploitation
  [63, [55]],
  // Protection bypass builds on UAF
  [59, [51]],

  // ── Domain 4: 安全防御 ──
  // Stack protection builds on overflow knowledge
  [71, [45]], [72, [71]],
  // Heap protection builds on heap overflow
  [75, [49]],
  // Secure coding builds on vuln knowledge
  [68, [45]],

  // ── Domain 5: 实战应用 ──
  // CTF builds on exploit + RE
  [82, [55, 21]],
  // Tool dev builds on vuln + defense
  [89, [68, 88]],
  // Malware builds on RE + injection
  [91, [21, 40]],
];

// ────────────────────────────────────────────────────────────
// HTML Animations
// ────────────────────────────────────────────────────────────

function atom45Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>栈溢出原理演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; overflow: hidden; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; letter-spacing: 2px; }
.stack-container { position: relative; width: 320px; }
.frame { position: relative; width: 100%; border: 2px solid #2a4a6a; margin-bottom: 2px; text-align: center; padding: 14px 10px; font-size: 0.85rem; transition: background 0.5s, border-color 0.5s; }
.frame .label { position: absolute; right: -120px; top: 50%; transform: translateY(-50%); font-size: 0.75rem; color: #8899aa; white-space: nowrap; }
.buffer { background: #1a3a5c; height: 100px; display: flex; align-items: center; justify-content: center; }
.buffer-content { color: #5bc0de; font-size: 0.8rem; }
.saved-ebp { background: #2a3a4a; height: 40px; display: flex; align-items: center; justify-content: center; }
.ret-addr { background: #4a1a1a; height: 40px; display: flex; align-items: center; justify-content: center; color: #e8563a; font-weight: bold; }
.ret-addr.corrupted { background: #8b0000; color: #ff4444; animation: pulse 0.5s infinite; }
.overflow-bytes { position: absolute; top: 0; left: 0; width: 100%; pointer-events: none; }
.byte { position: absolute; background: #e8963a; color: #0d1b2a; font-size: 0.6rem; padding: 2px 4px; border-radius: 2px; opacity: 0; font-weight: bold; }
@keyframes pulse { 0%,100% { box-shadow: 0 0 5px #ff0000; } 50% { box-shadow: 0 0 20px #ff0000, 0 0 40px #ff4444; } }
@keyframes overflow1 { 0% { top: 70px; opacity: 0; } 10% { opacity: 1; } 50% { top: 100px; } 100% { top: 140px; opacity: 0.8; } }
@keyframes overflow2 { 0% { top: 70px; opacity: 0; } 10% { opacity: 1; } 60% { top: 110px; } 100% { top: 150px; opacity: 0.8; } }
@keyframes overflow3 { 0% { top: 70px; opacity: 0; } 10% { opacity: 1; } 70% { top: 120px; } 100% { top: 180px; opacity: 0.8; } }
.arrow { position: absolute; left: -60px; top: 80px; color: #e8963a; font-size: 1.5rem; opacity: 0; animation: arrowShow 1s 0.5s forwards; }
@keyframes arrowShow { to { opacity: 1; } }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
.legend { display: flex; gap: 16px; margin-top: 16px; font-size: 0.7rem; }
.legend span { display: flex; align-items: center; gap: 4px; }
.legend .dot { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
</style>
</head>
<body>
<h1>栈溢出原理演示</h1>
<div class="stack-container">
  <div class="arrow">溢出 →</div>
  <div class="frame buffer" id="buffer">
    <div class="buffer-content">Buffer[16] (用户输入区)</div>
    <div class="overflow-bytes">
      <span class="byte" style="left:20%;animation:overflow1 3s 1s infinite">0x41</span>
      <span class="byte" style="left:40%;animation:overflow1 3s 1.2s infinite">0x42</span>
      <span class="byte" style="left:60%;animation:overflow2 3s 1.4s infinite">0x43</span>
      <span class="byte" style="left:80%;animation:overflow2 3s 1.6s infinite">0x44</span>
      <span class="byte" style="left:30%;animation:overflow3 3s 1.8s infinite">0x45</span>
      <span class="byte" style="left:70%;animation:overflow3 3s 2.0s infinite">0x46</span>
    </div>
    <span class="label">低地址 ↑</span>
  </div>
  <div class="frame saved-ebp" id="ebp">
    Saved EBP: 0x0040FF00
    <span class="label">保存的帧指针</span>
  </div>
  <div class="frame ret-addr" id="retaddr">
    Return Addr: 0x00401000
    <span class="label">返回地址</span>
  </div>
</div>
<div class="status" id="status">等待溢出...</div>
<div class="legend">
  <span><span class="dot" style="background:#1a3a5c"></span>缓冲区</span>
  <span><span class="dot" style="background:#2a3a4a"></span>保存的EBP</span>
  <span><span class="dot" style="background:#4a1a1a"></span>返回地址</span>
  <span><span class="dot" style="background:#e8963a"></span>溢出数据</span>
</div>
<script>
const retaddr = document.getElementById('retaddr');
const status = document.getElementById('status');
const cycle = [
  { delay: 0,   text: '等待溢出...', cls: false },
  { delay: 2500, text: '⚠ 溢出发生！返回地址被覆盖为 0x41424344', cls: true },
  { delay: 5500, text: '🔄 程序执行流被劫持 → 跳转到攻击者控制的地址', cls: true },
];
function animate() {
  cycle.forEach(({ delay, text, cls }) => {
    setTimeout(() => {
      status.textContent = text;
      retaddr.classList.toggle('corrupted', cls);
      if (cls) retaddr.textContent = 'Return Addr: 0x41424344';
      else retaddr.textContent = 'Return Addr: 0x00401000';
    }, delay);
  });
  setTimeout(animate, 7000);
}
animate();
</script>
</body>
</html>`;
}

function atom49Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>堆溢出原理演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.heap-row { display: flex; align-items: stretch; gap: 4px; margin-bottom: 8px; }
.chunk { border: 2px solid #2a4a6a; position: relative; min-width: 140px; }
.chunk-header { background: #1a2a3a; padding: 6px 10px; font-size: 0.7rem; color: #8899aa; border-bottom: 1px solid #2a4a6a; display: flex; justify-content: space-between; }
.chunk-data { padding: 14px 10px; font-size: 0.8rem; text-align: center; min-height: 50px; display: flex; align-items: center; justify-content: center; transition: background 0.4s; }
.chunk-a .chunk-data { background: #1a3a5c; }
.chunk-b .chunk-data { background: #1a4a3c; }
.chunk-b .chunk-data.corrupted { background: #4a1a1a; }
.size-field { color: #5bc0de; font-weight: bold; }
.overflow-particle { position: absolute; background: #e8963a; color: #0d1b2a; font-size: 0.55rem; padding: 1px 3px; border-radius: 2px; opacity: 0; pointer-events: none; }
@keyframes flyRight { 0% { left: 70%; opacity: 0; } 15% { opacity: 1; } 100% { left: 110%; opacity: 0; } }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
.legend { display: flex; gap: 16px; margin-top: 14px; font-size: 0.7rem; }
.legend .dot { width: 10px; height: 10px; border-radius: 2px; display: inline-block; margin-right: 4px; vertical-align: middle; }
.note { margin-top: 10px; font-size: 0.7rem; color: #667788; max-width: 420px; text-align: center; }
</style>
</head>
<body>
<h1>堆溢出原理演示</h1>
<div style="display:flex;gap:4px;">
  <div class="chunk chunk-a" style="width:200px;">
    <div class="chunk-header"><span>Chunk A</span><span>size: <span class="size-field">0x20</span></span></div>
    <div class="chunk-data" id="dataA">
      User Data (16 bytes)
      <div id="particles"></div>
    </div>
  </div>
  <div class="chunk chunk-b" style="width:200px;">
    <div class="chunk-header"><span>Chunk B</span><span>size: <span class="size-field" id="sizeB">0x30</span></span></div>
    <div class="chunk-data" id="dataB">
      User Data (24 bytes)
    </div>
    <div class="chunk-header" style="border-top:1px solid #2a4a6a;border-bottom:none;">
      <span>FD: <span id="fdVal">0x0804a000</span></span>
      <span>BK: <span id="bkVal">0x0804b000</span></span>
    </div>
  </div>
</div>
<div class="status" id="status">正常状态：两个独立的堆块</div>
<div class="legend">
  <span><span class="dot" style="background:#1a3a5c"></span>Chunk A 数据区</span>
  <span><span class="dot" style="background:#1a4a3c"></span>Chunk B 数据区</span>
  <span><span class="dot" style="background:#e8963a"></span>溢出数据</span>
</div>
<div class="note">堆溢出可覆盖相邻 chunk 的元数据（size/FD/BK），导致任意地址读写</div>
<script>
const dataA = document.getElementById('dataA');
const dataB = document.getElementById('dataB');
const sizeB = document.getElementById('sizeB');
const fdVal = document.getElementById('fdVal');
const bkVal = document.getElementById('bkVal');
const status = document.getElementById('status');
const particles = document.getElementById('particles');

function spawnParticles() {
  particles.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const p = document.createElement('span');
    p.className = 'overflow-particle';
    p.textContent = '0x' + Math.floor(Math.random()*256).toString(16).toUpperCase().padStart(2,'0');
    p.style.animation = 'flyRight 2.5s ' + (i * 0.3) + 's forwards';
    p.style.top = (10 + i * 8) + 'px';
    particles.appendChild(p);
  }
}

function animate() {
  spawnParticles();
  setTimeout(() => {
    dataB.classList.add('corrupted');
    sizeB.textContent = '0xFF';
    sizeB.style.color = '#ff4444';
    fdVal.textContent = '0x41414141';
    fdVal.style.color = '#ff4444';
    bkVal.textContent = '0x42424242';
    bkVal.style.color = '#ff4444';
    status.textContent = '⚠ 溢出！Chunk B 的 size/FD/BK 被覆盖';
  }, 2000);
  setTimeout(() => {
    dataB.classList.remove('corrupted');
    sizeB.textContent = '0x30';
    sizeB.style.color = '';
    fdVal.textContent = '0x0804a000';
    fdVal.style.color = '';
    bkVal.textContent = '0x0804b000';
    bkVal.style.color = '';
    status.textContent = '正常状态：两个独立的堆块';
  }, 5000);
  setTimeout(animate, 5500);
}
animate();
</script>
</body>
</html>`;
}

function atom51Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>UAF漏洞演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 30px; }
.stage { display: flex; align-items: center; gap: 40px; }
.memory-block { width: 160px; height: 100px; border: 2px solid #2a4a6a; border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; transition: all 0.5s; position: relative; }
.memory-block .addr { font-size: 0.6rem; color: #667788; position: absolute; top: -18px; }
.memory-block .data { font-size: 0.9rem; font-weight: bold; transition: color 0.3s; }
.memory-block .tag { font-size: 0.65rem; color: #8899aa; margin-top: 6px; }
.ptr { width: 100px; height: 40px; border: 2px solid #e8963a; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; color: #e8963a; position: relative; }
.ptr .arrow { position: absolute; right: -24px; font-size: 1.2rem; }
.ptr-label { font-size: 0.6rem; color: #8899aa; position: absolute; top: -16px; }
.allocated { background: #1a3a5c; border-color: #5bc0de; }
.freed { background: #2a2a2a; border-color: #555; }
.freed .data { color: #666; }
.accessed { animation: flashRed 0.5s 3; }
@keyframes flashRed { 0%,100% { border-color: #555; background: #2a2a2a; } 50% { border-color: #ff4444; background: #4a1a1a; box-shadow: 0 0 20px rgba(255,0,0,0.4); } }
.step-indicator { display: flex; gap: 10px; margin-top: 30px; }
.step { width: 30px; height: 30px; border-radius: 50%; background: #1a2a3a; border: 2px solid #2a4a6a; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; transition: all 0.3s; }
.step.active { background: #e8963a; border-color: #e8963a; color: #0d1b2a; font-weight: bold; }
.status { margin-top: 16px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
.code-hint { margin-top: 12px; font-size: 0.7rem; color: #667788; font-family: monospace; }
</style>
</head>
<body>
<h1>UAF漏洞演示</h1>
<div class="stage">
  <div class="ptr" id="ptr">
    <span class="ptr-label">指针 p</span>
    *p <span class="arrow">→</span>
  </div>
  <div class="memory-block allocated" id="obj">
    <span class="addr">0x0804A000</span>
    <span class="data" id="objData">Secret Data</span>
    <span class="tag" id="objTag">已分配</span>
  </div>
</div>
<div class="step-indicator">
  <div class="step active" id="s1">1</div>
  <div class="step" id="s2">2</div>
  <div class="step" id="s3">3</div>
  <div class="step" id="s4">4</div>
</div>
<div class="status" id="status">1. 分配内存: obj = malloc(64)</div>
<div class="code-hint" id="codeHint">char *p = malloc(64); strcpy(p, "Secret Data");</div>
<script>
const obj = document.getElementById('obj');
const objData = document.getElementById('objData');
const objTag = document.getElementById('objTag');
const status = document.getElementById('status');
const codeHint = document.getElementById('codeHint');
const steps = [document.getElementById('s1'), document.getElementById('s2'), document.getElementById('s3'), document.getElementById('s4')];

function setActive(n) { steps.forEach((s, i) => s.classList.toggle('active', i === n)); }

const timeline = [
  { t: 0,    fn: () => { obj.className='memory-block allocated'; objData.textContent='Secret Data'; objData.style.color=''; objTag.textContent='已分配'; status.textContent='1. 分配内存: obj = malloc(64)'; codeHint.textContent='char *p = malloc(64); strcpy(p, "Secret Data");'; setActive(0); }},
  { t: 2000, fn: () => { status.textContent='2. 指针 p 指向对象'; codeHint.textContent='char *p = obj; // p 保存了地址'; setActive(1); }},
  { t: 4000, fn: () => { obj.className='memory-block freed'; objData.textContent='(已释放)'; objData.style.color='#666'; objTag.textContent='已释放'; status.textContent='3. free(obj) — 内存被释放！'; codeHint.textContent='free(obj); // 但 p 仍指向该地址！'; setActive(2); }},
  { t: 6000, fn: () => { obj.classList.add('accessed'); status.textContent='⚠ 4. p->data 访问已释放内存 → UAF!'; codeHint.textContent='printf("%s", p); // USE-AFTER-FREE!'; setActive(3); }},
];

function animate() {
  timeline.forEach(({ t, fn }) => setTimeout(fn, t));
  setTimeout(animate, 8500);
}
animate();
</script>
</body>
</html>`;
}

function atom55Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>ROP链构造演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.rop-chain { display: flex; flex-direction: column-reverse; gap: 2px; position: relative; }
.gadget { display: flex; align-items: center; border: 2px solid #2a4a6a; padding: 10px 16px; min-width: 340px; transition: all 0.4s; position: relative; }
.gadget .addr { color: #667788; font-size: 0.65rem; width: 90px; }
.gadget .code { color: #5bc0de; font-size: 0.8rem; flex: 1; }
.gadget .desc { color: #8899aa; font-size: 0.65rem; margin-left: 10px; }
.gadget.active { border-color: #e8963a; background: rgba(232,150,58,0.1); box-shadow: 0 0 15px rgba(232,150,58,0.2); }
.gadget.executed { border-color: #2a6a3a; background: rgba(42,106,58,0.15); }
.esp-pointer { position: absolute; left: -50px; width: 40px; height: 3px; background: #e8963a; transition: top 0.4s; }
.esp-label { position: absolute; left: -80px; color: #e8963a; font-size: 0.7rem; white-space: nowrap; }
.registers { display: flex; gap: 16px; margin-top: 20px; font-size: 0.75rem; }
.reg { padding: 6px 12px; border: 1px solid #2a4a6a; border-radius: 4px; }
.reg .name { color: #8899aa; margin-right: 6px; }
.reg .val { color: #5bc0de; }
.reg .val.changed { color: #e8963a; }
.status { margin-top: 16px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
</style>
</head>
<body>
<h1>ROP链构造演示</h1>
<div class="rop-chain" id="chain">
  <div class="gadget" id="g0"><span class="addr">0x080484a3</span><span class="code">pop rdi; ret</span><span class="desc">设置第1参数</span></div>
  <div class="gadget" id="g1"><span class="addr">0x08049000</span><span class="code">0x00000001</span><span class="desc">rdi = 1 (fd=stdout)</span></div>
  <div class="gadget" id="g2"><span class="addr">0x080484a1</span><span class="code">pop rsi; ret</span><span class="desc">设置第2参数</span></div>
  <div class="gadget" id="g3"><span class="addr">0x0804a020</span><span class="code">buf_addr</span><span class="desc">rsi = 缓冲区地址</span></div>
  <div class="gadget" id="g4"><span class="addr">0x080484b9</span><span class="code">pop rdx; ret</span><span class="desc">设置第3参数</span></div>
  <div class="gadget" id="g5"><span class="addr">0x00000010</span><span class="code">0x10</span><span class="desc">rdx = 16 (长度)</span></div>
  <div class="gadget" id="g6"><span class="addr">0x080483d0</span><span class="code">call write@plt</span><span class="desc">write(1, buf, 16)</span></div>
</div>
<div class="registers">
  <div class="reg"><span class="name">RDI:</span><span class="val" id="rdiVal">????????</span></div>
  <div class="reg"><span class="name">RSI:</span><span class="val" id="rsiVal">????????</span></div>
  <div class="reg"><span class="name">RDX:</span><span class="val" id="rdxVal">????????</span></div>
  <div class="reg"><span class="name">RIP:</span><span class="val" id="ripVal">0x080484a3</span></div>
</div>
<div class="status" id="status">准备执行 ROP 链...</div>
<script>
const gadgets = Array.from(document.querySelectorAll('.gadget'));
const rdi = document.getElementById('rdiVal');
const rsi = document.getElementById('rsiVal');
const rdx = document.getElementById('rdxVal');
const rip = document.getElementById('ripVal');
const status = document.getElementById('status');
const regChanges = [
  {}, // g0: pop rdi
  { rdi: '0x00000001' },
  {}, // g2: pop rsi
  { rsi: '0x0804a020' },
  {}, // g4: pop rdx
  { rdx: '0x00000010' },
  { call: true },
];

function animate() {
  gadgets.forEach(g => { g.classList.remove('active', 'executed'); });
  rdi.textContent = '????????'; rdi.classList.remove('changed');
  rsi.textContent = '????????'; rsi.classList.remove('changed');
  rdx.textContent = '????????'; rdx.classList.remove('changed');
  rip.textContent = '0x080484a3';
  status.textContent = '准备执行 ROP 链...';
  let i = 0;
  function step() {
    if (i >= gadgets.length) {
      status.textContent = '✅ ROP 链执行完毕！成功调用 write()';
      setTimeout(animate, 3000);
      return;
    }
    gadgets.forEach((g, idx) => {
      g.classList.remove('active');
      if (idx < i) g.classList.add('executed');
    });
    gadgets[i].classList.add('active');
    const change = regChanges[i];
    if (change.rdi) { rdi.textContent = change.rdi; rdi.classList.add('changed'); }
    if (change.rsi) { rsi.textContent = change.rsi; rsi.classList.add('changed'); }
    if (change.rdx) { rdx.textContent = change.rdx; rdx.classList.add('changed'); }
    if (i + 1 < gadgets.length) rip.textContent = gadgets[i + 1].querySelector('.addr').textContent;
    const code = gadgets[i].querySelector('.code').textContent;
    status.textContent = '执行: ' + code;
    i++;
    setTimeout(step, 1200);
  }
  setTimeout(step, 800);
}
animate();
</script>
</body>
</html>`;
}

function atom72Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>NX/DEP保护机制</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.mem-layout { display: flex; flex-direction: column; gap: 4px; width: 420px; }
.region { display: flex; align-items: center; border: 2px solid #2a4a6a; padding: 12px 16px; transition: all 0.5s; position: relative; }
.region .name { font-size: 0.9rem; width: 80px; font-weight: bold; }
.region .range { font-size: 0.65rem; color: #667788; flex: 1; }
.region .nxbit { font-size: 0.75rem; padding: 3px 10px; border-radius: 3px; font-weight: bold; transition: all 0.4s; }
.nx-on { background: #2a6a3a; color: #4aff7a; }
.nx-off { background: #4a1a1a; color: #ff6644; }
.region.stack { background: #1a2a4a; }
.region.heap { background: #1a3a3a; }
.region.code { background: #2a2a1a; }
.shellcode-attempt { position: absolute; right: -140px; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 6px; opacity: 0; transition: opacity 0.4s; }
.shellcode-attempt.visible { opacity: 1; }
.shellcode-bytes { font-size: 0.6rem; color: #e8963a; background: rgba(232,150,58,0.15); padding: 4px 8px; border-radius: 3px; }
.block-icon { font-size: 1.2rem; color: #ff4444; }
.blocked-text { font-size: 0.7rem; color: #ff4444; font-weight: bold; }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
.compare { display: flex; gap: 30px; margin-top: 16px; }
.compare-box { text-align: center; padding: 10px 20px; border: 1px solid #2a4a6a; border-radius: 6px; font-size: 0.75rem; }
.compare-box .label { color: #8899aa; margin-bottom: 4px; }
.compare-box .val { font-weight: bold; }
.compare-box .val.on { color: #4aff7a; }
.compare-box .val.off { color: #ff6644; }
</style>
</head>
<body>
<h1>NX/DEP保护机制</h1>
<div class="mem-layout">
  <div class="region stack" id="stackRegion">
    <span class="name" style="color:#5b8dee">栈 Stack</span>
    <span class="range">0x7FFF_FFFF ~ 0x7FFF_0000</span>
    <span class="nxbit nx-on" id="stackNx">NX=1</span>
    <div class="shellcode-attempt" id="stackShell">
      <span class="shellcode-bytes">\\x31\\xc0\\x50</span>
      <span class="block-icon">🚫</span>
      <span class="blocked-text">拒绝执行!</span>
    </div>
  </div>
  <div class="region heap" id="heapRegion">
    <span class="name" style="color:#5bde8e">堆 Heap</span>
    <span class="range">0x0804A000 ~ 0x0804B000</span>
    <span class="nxbit nx-on" id="heapNx">NX=1</span>
    <div class="shellcode-attempt" id="heapShell">
      <span class="shellcode-bytes">\\x31\\xc0\\x50</span>
      <span class="block-icon">🚫</span>
      <span class="blocked-text">拒绝执行!</span>
    </div>
  </div>
  <div class="region code" id="codeRegion">
    <span class="name" style="color:#deb85b">代码 Code</span>
    <span class="range">0x08048000 ~ 0x08049000</span>
    <span class="nxbit nx-off" id="codeNx">NX=0</span>
  </div>
</div>
<div class="status" id="status">NX 保护已启用：数据区域不可执行</div>
<div class="compare">
  <div class="compare-box"><div class="label">NX 启用</div><div class="val on">Shellcode 无法在栈/堆执行</div></div>
  <div class="compare-box"><div class="label">NX 禁用</div><div class="val off">Shellcode 可在任意区域执行</div></div>
</div>
<script>
const stackShell = document.getElementById('stackShell');
const heapShell = document.getElementById('heapShell');
const status = document.getElementById('status');
function animate() {
  status.textContent = 'NX 保护已启用：数据区域不可执行';
  setTimeout(() => {
    stackShell.classList.add('visible');
    status.textContent = '⚠ 攻击者尝试在栈上执行 Shellcode...';
  }, 1500);
  setTimeout(() => {
    status.textContent = '🚫 被 NX 位阻止！CPU 触发异常 → SIGSEGV';
  }, 3000);
  setTimeout(() => {
    stackShell.classList.remove('visible');
    heapShell.classList.add('visible');
    status.textContent = '⚠ 攻击者尝试在堆上执行 Shellcode...';
  }, 4500);
  setTimeout(() => {
    status.textContent = '🚫 再次被阻止！堆的 NX 位也为 1';
  }, 6000);
  setTimeout(() => {
    heapShell.classList.remove('visible');
    status.textContent = '✅ NX/DEP 有效阻止了代码注入攻击';
  }, 7500);
  setTimeout(animate, 9500);
}
animate();
</script>
</body>
</html>`;
}

function atom73Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>ASLR随机化演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.runs { display: flex; gap: 24px; }
.run { width: 200px; border: 1px solid #2a4a6a; border-radius: 6px; overflow: hidden; opacity: 0; transition: opacity 0.5s; }
.run.visible { opacity: 1; }
.run-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.8rem; color: #e8963a; border-bottom: 1px solid #2a4a6a; }
.mem-map { padding: 8px; }
.segment { padding: 6px 10px; margin-bottom: 2px; font-size: 0.7rem; display: flex; justify-content: space-between; transition: all 0.6s; border-left: 3px solid; }
.segment .label { font-weight: bold; }
.segment .addr { color: #667788; font-family: monospace; }
.seg-stack { border-color: #5b8dee; background: rgba(91,141,238,0.08); }
.seg-lib { border-color: #deb85b; background: rgba(222,184,91,0.08); }
.seg-heap { border-color: #5bde8e; background: rgba(91,222,142,0.08); }
.seg-code { border-color: #de5b8e; background: rgba(222,91,142,0.08); }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
.note { margin-top: 10px; font-size: 0.7rem; color: #667788; max-width: 500px; text-align: center; }
</style>
</head>
<body>
<h1>ASLR随机化演示</h1>
<div class="runs" id="runs">
  <div class="run" id="run1"><div class="run-title">第 1 次执行</div><div class="mem-map" id="map1"></div></div>
  <div class="run" id="run2"><div class="run-title">第 2 次执行</div><div class="mem-map" id="map2"></div></div>
  <div class="run" id="run3"><div class="run-title">第 3 次执行</div><div class="mem-map" id="map3"></div></div>
</div>
<div class="status" id="status">ASLR: 每次加载基址随机化</div>
<div class="note">地址空间布局随机化使攻击者无法预测代码、库、栈、堆的加载地址</div>
<script>
function randomHex(base, range) {
  return '0x' + (base + Math.floor(Math.random() * range)).toString(16).toUpperCase().padStart(8, '0');
}
function renderMap(containerId) {
  const c = document.getElementById(containerId);
  const stackBase = randomHex(0x7FFF0000, 0xF000);
  const libBase = randomHex(0x7F000000, 0xFFFF0000);
  const heapBase = randomHex(0x08040000, 0x00100000);
  const codeBase = randomHex(0x00400000, 0x00200000);
  c.innerHTML = [
    { cls: 'seg-stack', label: '栈', addr: stackBase },
    { cls: 'seg-lib', label: 'libc.so', addr: libBase },
    { cls: 'seg-heap', label: '堆', addr: heapBase },
    { cls: 'seg-code', label: '.text', addr: codeBase },
  ].map(s => '<div class="segment ' + s.cls + '"><span class="label">' + s.label + '</span><span class="addr">' + s.addr + '</span></div>').join('');
}
const status = document.getElementById('status');
function animate() {
  ['run1','run2','run3'].forEach((id, i) => {
    setTimeout(() => {
      const el = document.getElementById(id);
      el.classList.add('visible');
      renderMap(id.replace('run','map'));
      status.textContent = '第 ' + (i+1) + ' 次加载：所有段地址均不同';
    }, i * 1500);
  });
  setTimeout(() => {
    status.textContent = '✅ ASLR 使每次执行地址布局完全不同';
  }, 5000);
  setTimeout(() => {
    ['run1','run2','run3'].forEach(id => document.getElementById(id).classList.remove('visible'));
    setTimeout(animate, 500);
  }, 7000);
}
animate();
</script>
</body>
</html>`;
}

function atom71Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>Stack Canary保护</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.stack { width: 340px; display: flex; flex-direction: column; gap: 2px; }
.slot { border: 2px solid #2a4a6a; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; transition: all 0.4s; position: relative; }
.slot .name { color: #8899aa; }
.slot .value { font-family: monospace; font-weight: bold; }
.buf { background: #1a3a5c; min-height: 70px; }
.canary { background: #3a3a1a; border-color: #8a8a2a; }
.canary .value { color: #e8d63a; }
.canary.corrupted { background: #4a1a1a; border-color: #ff4444; animation: canaryPulse 0.3s 4; }
.canary.corrupted .value { color: #ff4444; }
.ret { background: #4a1a1a; }
.ret .value { color: #e8563a; }
.ret.safe { border-color: #2a6a3a; }
@keyframes canaryPulse { 0%,100% { box-shadow: none; } 50% { box-shadow: 0 0 20px rgba(255,68,68,0.6); } }
.overflow-particle { position: absolute; right: -40px; background: #e8963a; color: #0d1b2a; font-size: 0.55rem; padding: 1px 3px; border-radius: 2px; opacity: 0; }
@keyframes overflowUp { 0% { bottom: 50%; opacity: 0; } 20% { opacity: 1; } 100% { bottom: 120%; opacity: 0; } }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; max-width: 420px; text-align: center; }
.label-side { position: absolute; left: -90px; top: 50%; transform: translateY(-50%); font-size: 0.65rem; color: #667788; white-space: nowrap; }
</style>
</head>
<body>
<h1>Stack Canary保护</h1>
<div class="stack">
  <div class="slot buf" id="buffer">
    <span class="name">Buffer[32]</span>
    <span class="value" id="bufVal">00 00 00 00 ...</span>
    <span class="label-side">局部变量</span>
  </div>
  <div class="slot canary" id="canary">
    <span class="name">🛡 Canary</span>
    <span class="value" id="canaryVal">0xA3F28B00</span>
    <span class="label-side">随机值保护</span>
  </div>
  <div class="slot" style="background:#2a3a4a;">
    <span class="name">Saved EBP</span>
    <span class="value">0x7FFF0F00</span>
  </div>
  <div class="slot ret" id="retSlot">
    <span class="name">Return Addr</span>
    <span class="value" id="retVal">0x00401000</span>
    <span class="label-side">保护目标</span>
  </div>
</div>
<div class="status" id="status">Canary 值: 0xA3F28B00 — 溢出将被检测</div>
<script>
const canary = document.getElementById('canary');
const canaryVal = document.getElementById('canaryVal');
const bufVal = document.getElementById('bufVal');
const retSlot = document.getElementById('retSlot');
const retVal = document.getElementById('retVal');
const status = document.getElementById('status');
const buffer = document.getElementById('buffer');

function animate() {
  // Reset
  canary.className = 'slot canary'; canaryVal.textContent = '0xA3F28B00';
  retSlot.className = 'slot ret'; retVal.textContent = '0x00401000';
  bufVal.textContent = '00 00 00 00 ...';
  status.textContent = 'Canary 值: 0xA3F28B00 — 溢出将被检测';
  setTimeout(() => {
    bufVal.textContent = '41 41 41 41 ...';
    status.textContent = '⚠ 缓冲区溢出开始...';
  }, 1500);
  setTimeout(() => {
    canary.classList.add('corrupted');
    canaryVal.textContent = '0x41414141';
    status.textContent = '🚨 Canary 被覆盖！0xA3F28B00 → 0x41414141';
  }, 3000);
  setTimeout(() => {
    status.textContent = '⛔ __stack_chk_fail() 触发！程序终止';
    retSlot.classList.add('safe');
  }, 4500);
  setTimeout(() => {
    status.textContent = '✅ 返回地址受到保护，攻击失败';
  }, 6000);
  setTimeout(animate, 8000);
}
animate();
</script>
</body>
</html>`;
}

function atom53Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>格式化字符串漏洞</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.scene { display: flex; gap: 40px; align-items: flex-start; }
.code-panel { width: 280px; }
.code-line { padding: 6px 12px; font-size: 0.75rem; border-left: 3px solid transparent; transition: all 0.3s; }
.code-line.active { border-color: #e8963a; background: rgba(232,150,58,0.1); }
.code-line .ln { color: #445566; margin-right: 10px; }
.code-line .kw { color: #c678dd; }
.code-line .fn { color: #61afef; }
.code-line .str { color: #98c379; }
.code-line .var { color: #e5c07b; }
.code-line .cmt { color: #5c6370; font-style: italic; }
.stack-panel { width: 200px; }
.stack-title { font-size: 0.8rem; color: #8899aa; margin-bottom: 8px; text-align: center; }
.stack-slot { border: 1px solid #2a4a6a; padding: 8px 12px; font-size: 0.7rem; display: flex; justify-content: space-between; margin-bottom: 2px; transition: all 0.3s; }
.stack-slot.highlight { background: rgba(232,150,58,0.15); border-color: #e8963a; }
.stack-slot.written { background: rgba(255,68,68,0.15); border-color: #ff4444; }
.stack-slot .saddr { color: #667788; }
.stack-slot .sval { color: #5bc0de; font-family: monospace; }
.stack-slot.written .sval { color: #ff4444; }
.arrow-flow { position: relative; width: 40px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 200px; }
.arrow-text { color: #e8963a; font-size: 0.7rem; writing-mode: vertical-lr; letter-spacing: 2px; }
.output-box { margin-top: 20px; border: 1px solid #2a4a6a; padding: 10px 16px; font-size: 0.8rem; min-height: 36px; font-family: monospace; width: 520px; transition: all 0.3s; }
.output-box.danger { border-color: #ff4444; color: #ff4444; }
.status { margin-top: 16px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
</style>
</head>
<body>
<h1>格式化字符串漏洞</h1>
<div class="scene">
  <div class="code-panel">
    <div class="code-line" id="cl1"><span class="ln">1</span><span class="kw">char</span> <span class="var">input</span>[] = <span class="str">"%x %x %n"</span>;</div>
    <div class="code-line" id="cl2"><span class="ln">2</span><span class="cmt">// 危险！直接用用户输入做格式串</span></div>
    <div class="code-line active" id="cl3"><span class="ln">3</span><span class="fn">printf</span>(<span class="var">input</span>);</div>
    <div class="code-line" id="cl4"><span class="ln">4</span><span class="cmt">// 安全写法:</span></div>
    <div class="code-line" id="cl5"><span class="ln">5</span><span class="fn">printf</span>(<span class="str">"%s"</span>, <span class="var">input</span>);</div>
  </div>
  <div class="arrow-flow"><span class="arrow-text">读取栈</span></div>
  <div class="stack-panel">
    <div class="stack-title">栈内容 (自顶向下)</div>
    <div class="stack-slot" id="ss0"><span class="saddr">ESP+0</span><span class="sval">fmt_str_ptr</span></div>
    <div class="stack-slot" id="ss1"><span class="saddr">ESP+4</span><span class="sval" id="sv1">0x0804A000</span></div>
    <div class="stack-slot" id="ss2"><span class="saddr">ESP+8</span><span class="sval" id="sv2">0x00000025</span></div>
    <div class="stack-slot" id="ss3"><span class="saddr">ESP+12</span><span class="sval" id="sv3">target_addr</span></div>
    <div class="stack-slot" id="ss4"><span class="saddr">ESP+16</span><span class="sval">0x7FFF0100</span></div>
  </div>
</div>
<div class="output-box" id="output">等待执行 printf(input)...</div>
<div class="status" id="status">格式化字符串漏洞演示</div>
<script>
const slots = [document.getElementById('ss0'), document.getElementById('ss1'), document.getElementById('ss2'), document.getElementById('ss3'), document.getElementById('ss4')];
const output = document.getElementById('output');
const status = document.getElementById('status');
function animate() {
  slots.forEach(s => s.classList.remove('highlight', 'written'));
  output.classList.remove('danger');
  output.textContent = '等待执行 printf(input)...';
  status.textContent = '格式化字符串漏洞演示';
  setTimeout(() => {
    slots[1].classList.add('highlight');
    output.textContent = '%x → 读取栈值: 0x0804A000';
    status.textContent = '%x: 从栈上读取第1个参数';
  }, 1500);
  setTimeout(() => {
    slots[1].classList.remove('highlight');
    slots[2].classList.add('highlight');
    output.textContent = '%x %x → 0x0804A000 0x00000025';
    status.textContent = '%x: 继续读取下一个栈值';
  }, 3000);
  setTimeout(() => {
    slots[2].classList.remove('highlight');
    slots[3].classList.add('written');
    output.textContent = '%n → 将计数值写入 target_addr!';
    output.classList.add('danger');
    status.textContent = '🚨 %n: 任意地址写入！可覆盖返回地址';
  }, 4500);
  setTimeout(() => {
    status.textContent = '⚠ 攻击者可读取/写入任意内存地址';
  }, 6000);
  setTimeout(animate, 8000);
}
animate();
</script>
</body>
</html>`;
}

function atom17Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>PE文件结构</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.pe-file { width: 380px; display: flex; flex-direction: column; gap: 2px; }
.section { border: 2px solid #2a4a6a; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; transition: all 0.4s; cursor: default; }
.section .name { font-size: 0.85rem; font-weight: bold; }
.section .detail { font-size: 0.65rem; color: #667788; }
.section .offset { font-size: 0.6rem; color: #445566; font-family: monospace; }
.section.highlight { border-color: #e8963a; background: rgba(232,150,58,0.12); box-shadow: 0 0 10px rgba(232,150,58,0.15); }
.s-dos { background: #1a2a3a; }
.s-pe { background: #2a1a2a; }
.s-fh { background: #1a3a2a; }
.s-oh { background: #2a2a1a; }
.s-sh { background: #1a2a4a; }
.s-data { background: #1a3a3a; }
.info-panel { margin-top: 20px; width: 380px; border: 1px solid #2a4a6a; border-radius: 6px; padding: 12px 16px; min-height: 60px; font-size: 0.75rem; transition: all 0.3s; }
.info-panel .info-title { color: #e8963a; font-weight: bold; margin-bottom: 4px; }
.info-panel .info-body { color: #8899aa; line-height: 1.5; }
.status { margin-top: 12px; font-size: 0.8rem; color: #667788; }
</style>
</head>
<body>
<h1>PE文件结构</h1>
<div class="pe-file" id="pefile">
  <div class="section s-dos" id="sec0"><div><div class="name">DOS Header</div><div class="detail">MZ 魔数 + DOS Stub</div></div><span class="offset">0x000</span></div>
  <div class="section s-pe" id="sec1"><div><div class="name">PE Signature</div><div class="detail">"PE\\0\\0" 4字节</div></div><span class="offset">0x080</span></div>
  <div class="section s-fh" id="sec2"><div><div class="name">File Header</div><div class="detail">COFF 头: 机器类型/节数量</div></div><span class="offset">0x084</span></div>
  <div class="section s-oh" id="sec3"><div><div class="name">Optional Header</div><div class="detail">入口点/镜像基址/对齐方式</div></div><span class="offset">0x098</span></div>
  <div class="section s-sh" id="sec4"><div><div class="name">Section Table</div><div class="detail">节表头: .text .data .rdata .rsrc</div></div><span class="offset">0x138</span></div>
  <div class="section s-data" id="sec5"><div><div class="name">.text 代码段</div><div class="detail">可执行代码</div></div><span class="offset">0x1000</span></div>
  <div class="section s-data" id="sec6"><div><div class="name">.data 数据段</div><div class="detail">已初始化全局变量</div></div><span class="offset">0x2000</span></div>
  <div class="section s-data" id="sec7"><div><div class="name">.rsrc 资源段</div><div class="detail">图标/版本/对话框</div></div><span class="offset">0x3000</span></div>
</div>
<div class="info-panel" id="info"><div class="info-title">PE 文件结构</div><div class="info-body">点击或等待自动遍历各结构...</div></div>
<div class="status" id="status">PE (Portable Executable) — Windows 可执行文件格式</div>
<script>
const infos = [
  { title: 'DOS Header', body: '以 "MZ" (0x5A4D) 开头，包含 e_lfanew 字段指向 PE 签名位置。DOS Stub 是一段小程序，输出 "This program cannot be run in DOS mode"。' },
  { title: 'PE Signature', body: '4字节签名 "PE\\0\\0" (0x00004550)，是 DOS Header 之后定位 PE 结构的标志。' },
  { title: 'File Header (COFF)', body: '20字节：Machine (0x14C=i386)、NumberOfSections、TimeDateStamp、SizeOfOptionalHeader 等。' },
  { title: 'Optional Header', body: '包含 AddressOfEntryPoint (入口点RVA)、ImageBase (首选加载地址)、SectionAlignment、DataDirectory (导入表/导出表等)。' },
  { title: 'Section Table', body: '每个节 (Section) 40字节描述符：Name、VirtualSize、VirtualAddress、RawSize、RawAddress、Characteristics。' },
  { title: '.text 代码段', body: '包含编译后的机器码，Characteristics 标记为 IMAGE_SCN_MEM_EXECUTE | READ。' },
  { title: '.data 数据段', body: '包含已初始化的全局/静态变量，Characteristics 标记为 READ | WRITE。' },
  { title: '.rsrc 资源段', body: '包含图标、版本信息、对话框模板、字符串表等 Windows 资源数据。' },
];
const secs = Array.from({ length: 8 }, (_, i) => document.getElementById('sec' + i));
const info = document.getElementById('info');
const status = document.getElementById('status');
let idx = 0;
function highlight() {
  secs.forEach(s => s.classList.remove('highlight'));
  secs[idx].classList.add('highlight');
  info.querySelector('.info-title').textContent = infos[idx].title;
  info.querySelector('.info-body').textContent = infos[idx].body;
  status.textContent = (idx + 1) + '/8 — ' + infos[idx].title;
  idx = (idx + 1) % 8;
}
highlight();
setInterval(highlight, 2500);
</script>
</body>
</html>`;
}

function atom40Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>DLL注入过程</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.processes { display: flex; gap: 60px; align-items: flex-start; }
.process { width: 200px; border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; }
.proc-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.85rem; font-weight: bold; border-bottom: 1px solid #2a4a6a; }
.proc-title .pid { color: #667788; font-weight: normal; font-size: 0.7rem; }
.proc-mem { padding: 10px; min-height: 200px; position: relative; }
.mem-region { padding: 6px 8px; margin-bottom: 3px; font-size: 0.65rem; border-left: 3px solid; transition: all 0.4s; }
.mem-region.code { border-color: #5b8dee; background: rgba(91,141,238,0.06); }
.mem-region.data { border-color: #5bde8e; background: rgba(91,222,142,0.06); }
.mem-region.injected { border-color: #e8963a; background: rgba(232,150,58,0.15); opacity: 0; transition: opacity 0.5s; }
.mem-region.injected.visible { opacity: 1; }
.flow-steps { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; width: 480px; }
.flow-step { display: flex; align-items: center; gap: 10px; padding: 8px 14px; border: 1px solid #2a4a6a; border-radius: 6px; font-size: 0.75rem; opacity: 0.4; transition: all 0.4s; }
.flow-step.active { opacity: 1; border-color: #e8963a; background: rgba(232,150,58,0.1); }
.flow-step.done { opacity: 0.7; border-color: #2a6a3a; background: rgba(42,106,58,0.1); }
.flow-step .step-num { width: 24px; height: 24px; border-radius: 50%; background: #1a2a3a; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; font-weight: bold; flex-shrink: 0; }
.flow-step.active .step-num { background: #e8963a; color: #0d1b2a; }
.flow-step .step-api { color: #61afef; font-family: monospace; width: 180px; }
.flow-step .step-desc { color: #8899aa; }
.status { margin-top: 16px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
</style>
</head>
<body>
<h1>DLL注入过程</h1>
<div class="processes">
  <div class="process">
    <div class="proc-title">注入器进程 <span class="pid">PID: 1234</span></div>
    <div class="proc-mem">
      <div class="mem-region code">.text 代码段</div>
      <div class="mem-region data">.data 数据段</div>
      <div class="mem-region data">malicious.dll 路径</div>
    </div>
  </div>
  <div class="process">
    <div class="proc-title">目标进程 <span class="pid">PID: 5678</span></div>
    <div class="proc-mem">
      <div class="mem-region code">.text 代码段</div>
      <div class="mem-region data">.data 数据段</div>
      <div class="mem-region code">kernel32.dll</div>
      <div class="mem-region injected" id="injectedRegion">🔴 malicious.dll (注入)</div>
    </div>
  </div>
</div>
<div class="flow-steps">
  <div class="flow-step" id="fs1"><span class="step-num">1</span><span class="step-api">OpenProcess()</span><span class="step-desc">获取目标进程句柄</span></div>
  <div class="flow-step" id="fs2"><span class="step-num">2</span><span class="step-api">VirtualAllocEx()</span><span class="step-desc">在目标进程中分配内存</span></div>
  <div class="flow-step" id="fs3"><span class="step-num">3</span><span class="step-api">WriteProcessMemory()</span><span class="step-desc">写入 DLL 路径字符串</span></div>
  <div class="flow-step" id="fs4"><span class="step-num">4</span><span class="step-api">CreateRemoteThread()</span><span class="step-desc">远程线程调用 LoadLibrary</span></div>
</div>
<div class="status" id="status">DLL注入四步流程</div>
<script>
const steps = [document.getElementById('fs1'), document.getElementById('fs2'), document.getElementById('fs3'), document.getElementById('fs4')];
const injected = document.getElementById('injectedRegion');
const status = document.getElementById('status');
const labels = ['OpenProcess: 打开目标进程...', 'VirtualAllocEx: 在目标进程分配内存...', 'WriteProcessMemory: 写入DLL路径...', 'CreateRemoteThread: 创建远程线程加载DLL!'];
function animate() {
  steps.forEach(s => s.classList.remove('active', 'done'));
  injected.classList.remove('visible');
  status.textContent = 'DLL注入四步流程';
  steps.forEach((step, i) => {
    setTimeout(() => {
      steps.forEach(s => s.classList.remove('active'));
      if (i > 0) steps[i - 1].classList.add('done');
      step.classList.add('active');
      status.textContent = labels[i];
      if (i === 3) {
        setTimeout(() => injected.classList.add('visible'), 500);
      }
    }, (i + 1) * 2000);
  });
  setTimeout(() => {
    status.textContent = '✅ DLL 成功注入到目标进程地址空间';
    setTimeout(animate, 3000);
  }, 10000);
}
animate();
</script>
</body>
</html>`;
}

function atom21Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>反汇编过程</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.pipeline { display: flex; align-items: center; gap: 20px; }
.panel { width: 200px; border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; }
.panel-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.8rem; color: #8899aa; border-bottom: 1px solid #2a4a6a; }
.panel-body { padding: 10px; min-height: 180px; }
.hex-line { font-size: 0.7rem; padding: 3px 0; color: #5bc0de; transition: all 0.3s; font-family: monospace; }
.hex-line.highlight { color: #e8963a; background: rgba(232,150,58,0.1); }
.asm-line { font-size: 0.7rem; padding: 3px 0; color: #98c379; transition: all 0.3s; font-family: monospace; }
.asm-line.highlight { color: #e8963a; background: rgba(232,150,58,0.1); }
.asm-line .addr { color: #667788; margin-right: 8px; }
.asm-line .mnemonic { color: #c678dd; }
.asm-line .operand { color: #e5c07b; }
.arrow-col { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.arrow-icon { font-size: 1.5rem; color: #e8963a; }
.arrow-label { font-size: 0.6rem; color: #667788; text-align: center; }
.engine-box { border: 2px solid #e8963a; border-radius: 8px; padding: 12px; text-align: center; background: rgba(232,150,58,0.05); }
.engine-name { color: #e8963a; font-size: 0.9rem; font-weight: bold; }
.engine-desc { color: #667788; font-size: 0.65rem; margin-top: 4px; }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
</style>
</head>
<body>
<h1>反汇编过程</h1>
<div class="pipeline">
  <div class="panel">
    <div class="panel-title">二进制机器码</div>
    <div class="panel-body" id="hexPanel"></div>
  </div>
  <div class="arrow-col">
    <span class="arrow-icon">→</span>
    <span class="arrow-label">解码</span>
  </div>
  <div class="engine-box">
    <div class="engine-name" id="engineName">反汇编引擎</div>
    <div class="engine-desc" id="engineDesc">x86 指令解码器</div>
  </div>
  <div class="arrow-col">
    <span class="arrow-icon">→</span>
    <span class="arrow-label">输出</span>
  </div>
  <div class="panel">
    <div class="panel-title">汇编助记符</div>
    <div class="panel-body" id="asmPanel"></div>
  </div>
</div>
<div class="status" id="status">机器码 → 反汇编引擎 → 汇编指令</div>
<script>
const instructions = [
  { hex: '55',           asm: ['push', 'ebp'] },
  { hex: '89 E5',        asm: ['mov', 'ebp, esp'] },
  { hex: '83 EC 10',     asm: ['sub', 'esp, 0x10'] },
  { hex: 'C7 45 FC 00',  asm: ['mov', 'dword [ebp-4], 0x0'] },
  { hex: '8B 45 FC',     asm: ['mov', 'eax, dword [ebp-4]'] },
  { hex: 'C9',           asm: ['leave'] },
  { hex: 'C3',           asm: ['ret'] },
];
const hexPanel = document.getElementById('hexPanel');
const asmPanel = document.getElementById('asmPanel');
const engineName = document.getElementById('engineName');
const engineDesc = document.getElementById('engineDesc');
const status = document.getElementById('status');
const engines = ['Capstone', 'XED', 'Zydis', 'BeaEngine', 'IDA 反汇编器'];

function render() {
  hexPanel.innerHTML = instructions.map((inst, i) =>
    '<div class="hex-line" id="hex' + i + '">' + inst.hex + '</div>'
  ).join('');
  asmPanel.innerHTML = instructions.map((inst, i) =>
    '<div class="asm-line" id="asm' + i + '"><span class="addr">' + (0x401000 + i * 4).toString(16).toUpperCase() + '</span><span class="mnemonic">' + inst.asm[0] + '</span> <span class="operand">' + inst.asm[1] + '</span></div>'
  ).join('');
}
render();

let idx = 0;
function animate() {
  document.querySelectorAll('.hex-line, .asm-line').forEach(el => el.classList.remove('highlight'));
  if (idx >= instructions.length) {
    status.textContent = '✅ 反汇编完成！所有指令已解码';
    idx = 0;
    setTimeout(() => { render(); animate(); }, 2000);
    return;
  }
  const eIdx = idx % engines.length;
  engineName.textContent = engines[eIdx];
  document.getElementById('hex' + idx).classList.add('highlight');
  document.getElementById('asm' + idx).classList.add('highlight');
  status.textContent = '解码: ' + instructions[idx].hex + ' → ' + instructions[idx].asm[0] + ' ' + instructions[idx].asm[1];
  idx++;
  setTimeout(animate, 1200);
}
animate();
</script>
</body>
</html>`;
}

function atom26Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>调试器工作原理</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.scene { display: flex; gap: 30px; align-items: flex-start; }
.code-view { width: 280px; border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; }
.code-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.8rem; color: #8899aa; }
.code-body { padding: 8px 0; }
.codeline { padding: 4px 12px; font-size: 0.75rem; display: flex; gap: 8px; transition: all 0.3s; }
.codeline .bp { width: 16px; text-align: center; flex-shrink: 0; }
.codeline .bp .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; transition: all 0.3s; }
.codeline .bp .dot.empty { background: transparent; border: 1px solid #445566; }
.codeline .bp .dot.set { background: #ff4444; box-shadow: 0 0 6px rgba(255,68,68,0.5); }
.codeline .code-addr { color: #445566; width: 60px; }
.codeline .code-bytes { color: #5bc0de; width: 80px; font-family: monospace; }
.codeline .code-text { color: #98c379; }
.codeline.executing { background: rgba(91,222,142,0.12); }
.codeline.trapped { background: rgba(255,68,68,0.12); }
.reg-view { width: 200px; border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; }
.reg-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.8rem; color: #8899aa; }
.reg-body { padding: 10px; }
.reg-row { font-size: 0.7rem; padding: 3px 0; display: flex; justify-content: space-between; transition: all 0.3s; }
.reg-row .rname { color: #8899aa; }
.reg-row .rval { color: #5bc0de; font-family: monospace; }
.reg-row.changed .rval { color: #e8963a; font-weight: bold; }
.eflags { margin-top: 8px; padding-top: 8px; border-top: 1px solid #2a4a6a; font-size: 0.65rem; color: #667788; }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; max-width: 500px; text-align: center; }
</style>
</head>
<body>
<h1>调试器工作原理</h1>
<div class="scene">
  <div class="code-view">
    <div class="code-title">目标进程代码</div>
    <div class="code-body" id="codeBody"></div>
  </div>
  <div class="reg-view">
    <div class="reg-title">寄存器状态</div>
    <div class="reg-body">
      <div class="reg-row"><span class="rname">EAX</span><span class="rval" id="rEax">00000000</span></div>
      <div class="reg-row"><span class="rname">EBX</span><span class="rval" id="rEbx">7FFE0000</span></div>
      <div class="reg-row"><span class="rname">ECX</span><span class="rval" id="rEcx">00000001</span></div>
      <div class="reg-row"><span class="rname">EDX</span><span class="rval" id="rEdx">00000000</span></div>
      <div class="reg-row"><span class="rname">ESP</span><span class="rval" id="rEsp">7FFF0F00</span></div>
      <div class="reg-row"><span class="rname">EBP</span><span class="rval" id="rEbp">7FFF0F20</span></div>
      <div class="reg-row"><span class="rname">EIP</span><span class="rval" id="rEip">00401000</span></div>
      <div class="eflags">FLAGS: <span id="flags">ZF=0 SF=0 CF=0</span></div>
    </div>
  </div>
</div>
<div class="status" id="status">调试器工作原理演示</div>
<script>
const code = [
  { addr: '00401000', bytes: '55',         text: 'push ebp',       origByte: '55' },
  { addr: '00401001', bytes: '89 E5',      text: 'mov ebp, esp',   origByte: '89' },
  { addr: '00401003', bytes: '83 EC 10',   text: 'sub esp, 0x10',  origByte: '83' },
  { addr: '00401006', bytes: 'CC',         text: 'int 3 ; 断点',    origByte: 'C7', isBP: true },
  { addr: '00401008', bytes: '8B 45 FC',   text: 'mov eax, [ebp-4]', origByte: '8B' },
  { addr: '0040100B', bytes: 'C9',         text: 'leave',           origByte: 'C9' },
  { addr: '0040100C', bytes: 'C3',         text: 'ret',             origByte: 'C3' },
];
const codeBody = document.getElementById('codeBody');
const statusEl = document.getElementById('status');

function renderCode(bpSet, execIdx, trapped) {
  codeBody.innerHTML = code.map((c, i) => {
    let cls = 'codeline';
    if (i === execIdx && !trapped) cls += ' executing';
    if (i === execIdx && trapped) cls += ' trapped';
    const dotCls = (bpSet && c.isBP) ? 'set' : 'empty';
    const displayBytes = (bpSet && c.isBP) ? 'CC' : c.origByte;
    return '<div class="' + cls + '"><span class="bp"><span class="dot ' + dotCls + '"></span></span><span class="code-addr">' + c.addr + '</span><span class="code-bytes">' + displayBytes + '</span><span class="code-text">' + c.text + '</span></div>';
  }).join('');
}

const rEip = document.getElementById('rEip');
const rEax = document.getElementById('rEax');
const flags = document.getElementById('flags');

function animate() {
  // Phase 1: Set breakpoint
  renderCode(true, -1, false);
  rEip.textContent = '00401000';
  rEax.textContent = '00000000';
  flags.textContent = 'ZF=0 SF=0 CF=0';
  statusEl.textContent = '1. 设置断点：将 0x00401006 处的字节替换为 0xCC (INT 3)';
  // Phase 2: Execute until trap
  let step = 0;
  const steps = [
    { idx: 0, msg: '2. 执行: push ebp', eip: '00401001' },
    { idx: 1, msg: '2. 执行: mov ebp, esp', eip: '00401003' },
    { idx: 2, msg: '2. 执行: sub esp, 0x10', eip: '00401006' },
    { idx: 3, msg: '3. 命中断点！INT 3 → 触发异常 → 调试器接管', eip: '00401006', trap: true },
    { idx: 3, msg: '4. 调试器检查寄存器状态...', eip: '00401006', trap: true, regChange: true },
    { idx: 3, msg: '5. 恢复原始字节，单步执行后重新设置断点', eip: '00401008', trap: false },
  ];
  steps.forEach((s, i) => {
    setTimeout(() => {
      renderCode(true, s.idx, s.trap || false);
      rEip.textContent = s.eip;
      statusEl.textContent = s.msg;
      if (s.regChange) {
        rEax.textContent = '7FFF0F20';
        rEax.parentElement.classList.add('changed');
        flags.textContent = 'ZF=1 SF=0 CF=0';
      }
    }, (i + 1) * 2000);
  });
  setTimeout(animate, 14000);
}
animate();
</script>
</body>
</html>`;
}

function atom54Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>整数溢出演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.counter-container { position: relative; width: 300px; height: 300px; display: flex; align-items: center; justify-content: center; }
.circle-bg { position: absolute; width: 240px; height: 240px; border-radius: 50%; border: 3px solid #2a4a6a; }
.circle-progress { position: absolute; width: 240px; height: 240px; }
.circle-progress svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.circle-progress circle { fill: none; stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset 0.3s, stroke 0.3s; }
.progress-track { stroke: #1a2a3a; }
.progress-bar { stroke: #5bc0de; }
.progress-bar.danger { stroke: #e8963a; }
.progress-bar.critical { stroke: #ff4444; }
.value-display { text-align: center; z-index: 1; }
.value-display .big-num { font-size: 3rem; font-weight: bold; color: #5bc0de; transition: color 0.3s; }
.value-display .big-num.danger { color: #e8963a; }
.value-display .big-num.critical { color: #ff4444; }
.value-display .big-num.overflow { color: #4aff7a; animation: flashGreen 0.5s 3; }
.value-display .type-label { font-size: 0.8rem; color: #8899aa; margin-top: 4px; }
.value-display .bin-repr { font-size: 0.7rem; color: #667788; margin-top: 8px; font-family: monospace; letter-spacing: 1px; word-break: break-all; max-width: 200px; }
@keyframes flashGreen { 0%,100% { color: #4aff7a; } 50% { color: #ffffff; text-shadow: 0 0 20px #4aff7a; } }
.code-example { margin-top: 24px; border: 1px solid #2a4a6a; border-radius: 6px; padding: 12px 16px; font-size: 0.75rem; width: 360px; }
.code-example .line { padding: 2px 0; }
.code-example .kw { color: #c678dd; }
.code-example .fn { color: #61afef; }
.code-example .num { color: #e5c07b; }
.code-example .cmt { color: #5c6370; }
.code-example .str { color: #98c379; }
.status { margin-top: 16px; font-size: 0.85rem; color: #e8963a; min-height: 24px; }
</style>
</head>
<body>
<h1>整数溢出演示</h1>
<div class="counter-container">
  <div class="circle-bg"></div>
  <div class="circle-progress">
    <svg viewBox="0 0 240 240">
      <circle class="progress-track" cx="120" cy="120" r="110" stroke-dasharray="691" stroke-dashoffset="0"/>
      <circle class="progress-bar" id="progressCircle" cx="120" cy="120" r="110" stroke-dasharray="691" stroke-dashoffset="691"/>
    </svg>
  </div>
  <div class="value-display">
    <div class="big-num" id="bigNum">0</div>
    <div class="type-label">uint8_t (0~255)</div>
    <div class="bin-repr" id="binRepr">00000000</div>
  </div>
</div>
<div class="code-example">
  <div class="line"><span class="kw">uint8_t</span> counter = <span class="num">0</span>;</div>
  <div class="line"><span class="kw">for</span> (<span class="kw">int</span> i = <span class="num">0</span>; i <= <span class="num">256</span>; i++) {</div>
  <div class="line">  counter++; <span class="cmt">// 当 counter=255 时 +1 → ?</span></div>
  <div class="line">}</div>
  <div class="line"><span class="fn">printf</span>(<span class="str">"%d"</span>, counter); <span class="cmt">// 输出: 0 !</span></div>
</div>
<div class="status" id="status">uint8 计数器: 0/255</div>
<script>
const bigNum = document.getElementById('bigNum');
const binRepr = document.getElementById('binRepr');
const circle = document.getElementById('progressCircle');
const status = document.getElementById('status');
const circumference = 691;

function toBin(n) { return n.toString(2).padStart(8, '0'); }
function updateDisplay(val, cls) {
  bigNum.textContent = val;
  bigNum.className = 'big-num' + (cls ? ' ' + cls : '');
  binRepr.textContent = toBin(val);
  const pct = val / 255;
  circle.style.strokeDashoffset = circumference * (1 - pct);
  circle.className = 'progress-bar' + (cls ? ' ' + cls : '');
}

let value = 0;
function animate() {
  value = 0;
  updateDisplay(0, '');
  status.textContent = 'uint8 计数器: 0/255';
  const interval = setInterval(() => {
    value++;
    if (value <= 200) {
      updateDisplay(value, '');
      status.textContent = 'uint8 计数器: ' + value + '/255';
    } else if (value <= 250) {
      updateDisplay(value, 'danger');
      status.textContent = '⚠ 接近上限: ' + value + '/255';
    } else if (value <= 255) {
      updateDisplay(value, 'critical');
      status.textContent = '🚨 即将溢出: ' + value + '/255';
    } else {
      updateDisplay(0, 'overflow');
      status.textContent = '💥 整数溢出! 255 + 1 = 0 (回绕)';
      clearInterval(interval);
      setTimeout(animate, 3000);
    }
  }, 50);
}
animate();
</script>
</body>
</html>`;
}

function atom31Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>加壳原理演示</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.stage { display: flex; align-items: center; gap: 20px; }
.pe-box { width: 180px; border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; transition: all 0.5s; }
.pe-title { background: #1a2a3a; padding: 8px; text-align: center; font-size: 0.8rem; font-weight: bold; border-bottom: 1px solid #2a4a6a; }
.pe-body { padding: 8px; }
.pe-section { padding: 5px 8px; margin-bottom: 2px; font-size: 0.65rem; border-left: 3px solid; transition: all 0.4s; }
.pe-section.text { border-color: #5b8dee; background: rgba(91,141,238,0.08); }
.pe-section.data { border-color: #5bde8e; background: rgba(91,222,142,0.08); }
.pe-section.rsrc { border-color: #deb85b; background: rgba(222,184,91,0.08); }
.pe-section.upx0 { border-color: #de5b8e; background: rgba(222,91,142,0.12); }
.pe-section.upx1 { border-color: #c678dd; background: rgba(198,120,221,0.12); }
.pe-section.stub { border-color: #e8963a; background: rgba(232,150,58,0.15); }
.pe-section.compressed { opacity: 0.5; }
.arrow-area { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.arrow-big { font-size: 2rem; color: #e8963a; }
.arrow-label { font-size: 0.65rem; color: #8899aa; text-align: center; max-width: 80px; }
.compressed .pe-section.text, .compressed .pe-section.data, .compressed .pe-section.rsrc { background-image: repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.03) 3px, rgba(255,255,255,0.03) 6px); }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; max-width: 450px; text-align: center; }
.size-info { display: flex; gap: 40px; margin-top: 12px; font-size: 0.75rem; }
.size-box { padding: 6px 14px; border: 1px solid #2a4a6a; border-radius: 4px; }
.size-box .label { color: #8899aa; }
.size-box .val { color: #5bc0de; font-weight: bold; }
</style>
</head>
<body>
<h1>加壳原理演示</h1>
<div class="stage">
  <div class="pe-box" id="originalPE">
    <div class="pe-title">原始 PE 文件</div>
    <div class="pe-body" id="origBody">
      <div class="pe-section text">.text (代码段) — 12KB</div>
      <div class="pe-section data">.data (数据段) — 4KB</div>
      <div class="pe-section rsrc">.rsrc (资源段) — 8KB</div>
    </div>
  </div>
  <div class="arrow-area" id="arrowArea">
    <span class="arrow-big">→</span>
    <span class="arrow-label" id="arrowLabel">加壳处理</span>
  </div>
  <div class="pe-box" id="packedPE" style="opacity: 0.3;">
    <div class="pe-title">加壳后 PE 文件</div>
    <div class="pe-body" id="packedBody">
    </div>
  </div>
</div>
<div class="size-info">
  <div class="size-box"><span class="label">原始大小: </span><span class="val">24 KB</span></div>
  <div class="size-box"><span class="label">加壳后: </span><span class="val" id="packedSize">—</span></div>
</div>
<div class="status" id="status">原始 PE 文件 — 包含未压缩的代码和数据</div>
<script>
const packedPE = document.getElementById('packedPE');
const packedBody = document.getElementById('packedBody');
const origBody = document.getElementById('origBody');
const status = document.getElementById('status');
const packedSize = document.getElementById('packedSize');
const arrowLabel = document.getElementById('arrowLabel');

function animate() {
  packedPE.style.opacity = '0.3';
  packedBody.innerHTML = '';
  origBody.querySelectorAll('.pe-section').forEach(s => s.classList.remove('compressed'));
  packedSize.textContent = '—';
  status.textContent = '原始 PE 文件 — 包含未压缩的代码和数据';
  setTimeout(() => {
    status.textContent = '加壳器开始压缩各节区...';
    arrowLabel.textContent = '压缩中...';
    origBody.querySelectorAll('.pe-section').forEach(s => s.classList.add('compressed'));
  }, 1500);
  setTimeout(() => {
    packedPE.style.opacity = '1';
    packedBody.innerHTML =
      '<div class="pe-section stub">UPX1 (解压桩) — 2KB</div>' +
      '<div class="pe-section upx0">.UPX0 (解压缓冲区)</div>' +
      '<div class="pe-section upx1">.UPX1 (压缩数据) — 10KB</div>';
    packedSize.textContent = '14 KB';
    status.textContent = '加壳完成！原始节被压缩 + 添加解压桩代码';
  }, 3500);
  setTimeout(() => {
    status.textContent = '运行时：解压桩先执行 → 解压原始节 → 跳转到OEP';
    arrowLabel.textContent = '运行时解压';
  }, 5500);
  setTimeout(() => {
    status.textContent = '✅ 壳保护了原始代码，增加逆向分析难度';
  }, 7500);
  setTimeout(animate, 10000);
}
animate();
</script>
</body>
</html>`;
}

function atom63Animation(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>Shellcode开发流程</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #0d1b2a; color: #e0e0e0; font-family: 'Consolas', 'Microsoft YaHei', monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
h1 { color: #e8963a; font-size: 1.4rem; margin-bottom: 24px; }
.pipeline { display: flex; flex-direction: column; gap: 12px; width: 500px; }
.stage { border: 2px solid #2a4a6a; border-radius: 8px; overflow: hidden; transition: all 0.5s; opacity: 0.4; }
.stage.active { opacity: 1; border-color: #e8963a; }
.stage.done { opacity: 0.7; border-color: #2a6a3a; }
.stage-header { background: #1a2a3a; padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #2a4a6a; }
.stage-header .stage-title { font-size: 0.85rem; font-weight: bold; }
.stage-header .stage-badge { font-size: 0.6rem; padding: 2px 8px; border-radius: 10px; background: #2a4a6a; color: #8899aa; }
.stage.active .stage-badge { background: #e8963a; color: #0d1b2a; }
.stage-body { padding: 10px 14px; font-size: 0.7rem; min-height: 50px; font-family: monospace; line-height: 1.6; }
.raw-bytes .byte { display: inline-block; padding: 2px 4px; margin: 1px; background: #1a2a3a; border-radius: 2px; color: #5bc0de; transition: all 0.3s; }
.raw-bytes .byte.highlight { background: #e8963a; color: #0d1b2a; }
.encoded-bytes .byte { display: inline-block; padding: 2px 4px; margin: 1px; background: #2a1a2a; border-radius: 2px; color: #c678dd; transition: all 0.3s; }
.decoded-area { display: flex; gap: 16px; }
.decoded-area .col { flex: 1; }
.decoded-area .col-title { font-size: 0.65rem; color: #8899aa; margin-bottom: 4px; }
.asm-inst { padding: 2px 0; color: #98c379; }
.asm-inst .mn { color: #c678dd; }
.status { margin-top: 20px; font-size: 0.85rem; color: #e8963a; min-height: 24px; max-width: 500px; text-align: center; }
.step-label { display: flex; gap: 16px; margin-bottom: 8px; }
.step-tag { font-size: 0.65rem; padding: 4px 10px; border: 1px solid #2a4a6a; border-radius: 4px; color: #667788; transition: all 0.3s; }
.step-tag.active { border-color: #e8963a; color: #e8963a; background: rgba(232,150,58,0.08); }
</style>
</head>
<body>
<h1>Shellcode开发流程</h1>
<div class="step-label">
  <span class="step-tag" id="tag1">① 编写汇编</span>
  <span class="step-tag" id="tag2">② 提取机器码</span>
  <span class="step-tag" id="tag3">③ XOR编码</span>
  <span class="step-tag" id="tag4">④ 运行时解码</span>
</div>
<div class="pipeline">
  <div class="stage" id="stage1">
    <div class="stage-header"><span class="stage-title">1. 汇编指令 (execve /bin/sh)</span><span class="stage-badge">ASM</span></div>
    <div class="stage-body">
      <div class="asm-inst"><span class="mn">xor</span> eax, eax</div>
      <div class="asm-inst"><span class="mn">push</span> eax</div>
      <div class="asm-inst"><span class="mn">push</span> 0x68732f2f ; "//sh"</div>
      <div class="asm-inst"><span class="mn">push</span> 0x6e69622f ; "/bin"</div>
      <div class="asm-inst"><span class="mn">mov</span> ebx, esp</div>
      <div class="asm-inst"><span class="mn">mov</span> al, 11</div>
      <div class="asm-inst"><span class="mn">int</span> 0x80</div>
    </div>
  </div>
  <div class="stage" id="stage2">
    <div class="stage-header"><span class="stage-title">2. 原始 Shellcode 字节</span><span class="stage-badge" id="byteCount">23 bytes</span></div>
    <div class="stage-body raw-bytes" id="rawBytes"></div>
  </div>
  <div class="stage" id="stage3">
    <div class="stage-header"><span class="stage-title">3. XOR 编码 (key=0xAA)</span><span class="stage-badge">ENCODED</span></div>
    <div class="stage-body encoded-bytes" id="encodedBytes"></div>
  </div>
  <div class="stage" id="stage4">
    <div class="stage-header"><span class="stage-title">4. 运行时解码 & 执行</span><span class="stage-badge">DECODE</span></div>
    <div class="stage-body">
      <div class="decoded-area">
        <div class="col"><div class="col-title">解码器 (Decoder Stub)</div><div class="asm-inst"><span class="mn">xor</span> byte [esi], 0xAA</div><div class="asm-inst"><span class="mn">inc</span> esi</div><div class="asm-inst"><span class="mn">loop</span> decode</div></div>
        <div class="col"><div class="col-title">解码后 Shellcode</div><div id="decodedResult" style="color:#5bc0de;">等待解码...</div></div>
      </div>
    </div>
  </div>
</div>
<div class="status" id="status">Shellcode 开发流程演示</div>
<script>
const rawShellcode = [0x31,0xC0,0x50,0x68,0x2F,0x2F,0x73,0x68,0x68,0x2F,0x62,0x69,0x6E,0x89,0xE3,0xB0,0x0B,0xCD,0x80];
const xorKey = 0xAA;
const encoded = rawShellcode.map(b => b ^ xorKey);
const rawBytes = document.getElementById('rawBytes');
const encodedBytes = document.getElementById('encodedBytes');
const decodedResult = document.getElementById('decodedResult');
const status = document.getElementById('status');
const tags = [document.getElementById('tag1'), document.getElementById('tag2'), document.getElementById('tag3'), document.getElementById('tag4')];
const stages = [document.getElementById('stage1'), document.getElementById('stage2'), document.getElementById('stage3'), document.getElementById('stage4')];

function toHex(b) { return '\\x' + b.toString(16).toUpperCase().padStart(2, '0'); }

function renderStages() {
  rawBytes.innerHTML = rawShellcode.map(b => '<span class="byte">' + toHex(b) + '</span>').join('');
  encodedBytes.innerHTML = encoded.map(b => '<span class="byte">' + toHex(b) + '</span>').join('');
}
renderStages();

function setActive(n) {
  tags.forEach((t, i) => t.classList.toggle('active', i === n));
  stages.forEach((s, i) => { s.classList.remove('active', 'done'); if (i < n) s.classList.add('done'); if (i === n) s.classList.add('active'); });
}

function animate() {
  stages.forEach(s => s.classList.remove('active', 'done'));
  tags.forEach(t => t.classList.remove('active'));
  decodedResult.textContent = '等待解码...';
  decodedResult.style.color = '#5bc0de';

  setActive(0);
  status.textContent = '① 编写位置无关的 x86 汇编指令';
  setTimeout(() => { setActive(1); status.textContent = '② 提取机器码: ' + rawShellcode.length + ' 字节'; }, 2500);
  setTimeout(() => { setActive(2); status.textContent = '③ XOR 编码避免坏字符 (NULL, 换行等)'; }, 5000);

  // Animate decoding
  setTimeout(() => {
    setActive(3);
    status.textContent = '④ 解码器逐字节 XOR 还原原始 Shellcode...';
    const bytes = encodedBytes.querySelectorAll('.byte');
    let idx = 0;
    const decodeInterval = setInterval(() => {
      if (idx < bytes.length) {
        bytes[idx].style.background = '#1a4a3a';
        bytes[idx].style.color = '#4aff7a';
        idx++;
      } else {
        clearInterval(decodeInterval);
        decodedResult.textContent = '✅ Shellcode 已还原 → execve("/bin/sh")';
        decodedResult.style.color = '#4aff7a';
        status.textContent = '✅ Shellcode 在目标进程内存中解码并执行!';
        setTimeout(() => { renderStages(); animate(); }, 3000);
      }
    }, 100);
  }, 7500);
}
animate();
</script>
</body>
</html>`;
}

// Map of atom_id → animation HTML generator
const animations: Record<number, () => string> = {
  17: atom17Animation,
  21: atom21Animation,
  26: atom26Animation,
  31: atom31Animation,
  40: atom40Animation,
  45: atom45Animation,
  49: atom49Animation,
  51: atom51Animation,
  53: atom53Animation,
  54: atom54Animation,
  55: atom55Animation,
  63: atom63Animation,
  71: atom71Animation,
  72: atom72Animation,
  73: atom73Animation,
};

// ────────────────────────────────────────────────────────────
// Main
// ────────────────────────────────────────────────────────────

async function main() {
  console.log("🔌 Connecting to database...");
  const conn = await mysql.createConnection(DB_URL);
  console.log("✅ Connected to vuln_partner\n");

  // ── Part 1: Prerequisites ──
  console.log("═══ Part 1: Setting prerequisite relationships ═══");
  let prereqOk = 0;
  let prereqSkip = 0;
  let prereqFail = 0;

  for (const [atomId, prereqIds] of prerequisites) {
    try {
      // Check if atom exists
      const [rows] = await conn.execute(
        "SELECT id FROM knowledge_atoms WHERE id = ?",
        [atomId]
      );
      if ((rows as any[]).length === 0) {
        console.log(`  ⚠ Atom ${atomId} not found, skipping`);
        prereqSkip++;
        continue;
      }

      // Set prerequisites as JSON array
      await conn.execute(
        "UPDATE knowledge_atoms SET prerequisites = ? WHERE id = ?",
        [JSON.stringify(prereqIds), atomId]
      );
      prereqOk++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ Atom ${atomId} prerequisites failed: ${msg}`);
      prereqFail++;
    }
  }

  console.log(`\n  Prerequisites: ✅ ${prereqOk} set, ⚠ ${prereqSkip} skipped, ✗ ${prereqFail} failed\n`);

  // ── Part 2: HTML Animations ──
  console.log("═══ Part 2: Seeding HTML animations ═══");
  let animOk = 0;
  let animSkip = 0;
  let animFail = 0;

  for (const [atomIdStr, genFn] of Object.entries(animations)) {
    const atomId = Number(atomIdStr);
    try {
      // Check if atom exists
      const [rows] = await conn.execute(
        "SELECT id FROM knowledge_atoms WHERE id = ?",
        [atomId]
      );
      if ((rows as any[]).length === 0) {
        console.log(`  ⚠ Atom ${atomId} not found, skipping animation`);
        animSkip++;
        continue;
      }

      const html = genFn();
      await conn.execute(
        "UPDATE knowledge_atoms SET animation_html = ? WHERE id = ?",
        [html, atomId]
      );
      const lines = html.split("\n").length;
      console.log(`  ✅ Atom ${atomId}: animation seeded (${lines} lines, ${html.length} chars)`);
      animOk++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ Atom ${atomId} animation failed: ${msg}`);
      animFail++;
    }
  }

  console.log(`\n  Animations: ✅ ${animOk} seeded, ⚠ ${animSkip} skipped, ✗ ${animFail} failed`);

  // ── Summary ──
  console.log("\n═══════════════════════════════════════");
  console.log("📊 Summary:");
  console.log(`   Prerequisites: ${prereqOk}/${prerequisites.length} relationships set`);
  console.log(`   Animations:    ${animOk}/${Object.keys(animations).length} HTML animations seeded`);
  console.log("═══════════════════════════════════════\n");

  await conn.end();
  console.log("🏁 Done!");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
