/* atom53 格式化字符串原理 — 分步动画
 * 叙事线：printf 正常取参 → 参数缺失时 %x 越界读栈 → %n 回写 → %Nc+%n 任意写 → 后果与防御
 */
import { scene, pack, C, type StepAnimationData } from "./theme";

/* 栈格子通用样式 */
const STK_CSS = `
.stk { display:flex; flex-direction:column; width:380px; border:1px solid ${C.border}; border-radius:10px; overflow:hidden; }
.srow { display:flex; align-items:center; height:32px; border-bottom:1px solid #16263f; font-family:monospace; font-size:12px; }
.srow:last-child { border-bottom:none; }
.slab { width:120px; text-align:right; padding-right:10px; color:${C.dim}; font-size:10px; flex-shrink:0; }
.sval { flex:1; padding:0 12px; }
.s-fmt { background:#a855f714; } .s-fmt .sval { color:${C.purple}; }
.s-arg { background:#00E5FF10; } .s-arg .sval { color:${C.cyan}; }
.s-leak { background:#FFB30012; } .s-leak .sval { color:${C.amber}; }
.s-tgt { background:#FF525212; } .s-tgt .sval { color:${C.red}; }
.hi { color:${C.dim}; font-size:10px; }
`;

const steps: StepAnimationData["steps"] = [
  {
    title: "正常调用：格式符与参数一一对应",
    description:
      "printf(\"name=%s, id=%d\", name, 42) 执行时，函数按格式串逐个解析格式符，并依次从栈上取对应位置的参数：%s 取第一个指针、%d 取第二个整数。printf 本身不知道传了几个参数——它完全信任格式串。",
    html: scene(
      STK_CSS +
      `
.pair { color:${C.green}; font-size:11px; font-family:monospace; }
`,
      `
<div class="stitle mono">printf("name=%s, id=%d", name, 42);</div>
<div class="row" style="gap:40px; align-items:center;">
  <div class="stk">
    <div class="srow s-fmt"><span class="slab">栈顶（fmt 指针）</span><div class="sval">"name=%s, id=%d"</div></div>
    <div class="srow s-arg"><span class="slab">第 1 个参数槽</span><div class="sval">→ name 的指针 <span class="pair">%s 取这里 ✓</span></div></div>
    <div class="srow s-arg"><span class="slab">第 2 个参数槽</span><div class="sval">42 <span class="pair">%d 取这里 ✓</span></div></div>
    <div class="srow"><span class="slab">更深处</span><div class="sval hi">调用者的栈数据…</div></div>
  </div>
  <div class="col" style="max-width:230px; gap:10px;">
    <div class="panel" style="font-size:12px; line-height:1.8;">输出：<span class="mono" style="color:${C.green};">name=Alice, id=42</span></div>
    <div class="ssub" style="text-align:left;">格式串是指挥棒，参数槽是乐手 —— printf 只数格式符，不数参数</div>
  </div>
</div>`,
    ),
  },
  {
    title: "漏洞触发：%x 读遍栈上数据",
    description:
      "若写成 printf(user_input)，用户输入 \"%x %x %x\" 就成了格式串。printf 照常去参数槽取参，可那里根本没有传参数——它读到的是栈上相邻的返回地址、栈指针、函数局部变量。每个 %x 泄露 4/8 字节，canary、libc 地址就这样流出来。",
    html: scene(
      STK_CSS +
      `
.leakline { animation:kblink 1.1s ease-in-out infinite; color:${C.amber}; }
.out { font-family:monospace; font-size:12px; color:${C.amber}; background:#FFB30010; border:1px solid ${C.amber}44; border-radius:8px; padding:8px 14px; }
`,
      `
<div class="stitle mono">printf(input); <span style="color:${C.amber}; font-size:13px;">// input = "%x %x %x"</span></div>
<div class="row" style="gap:36px; align-items:center;">
  <div class="stk">
    <div class="srow s-fmt"><span class="slab">栈顶（fmt）</span><div class="sval">"%x %x %x"</div></div>
    <div class="srow s-leak leakline"><span class="slab">本应是参数1</span><div class="sval">7ffc9a20 ← 栈指针被读</div></div>
    <div class="srow s-leak leakline"><span class="slab">本应是参数2</span><div class="sval">deadbeef ← 返回地址被读</div></div>
    <div class="srow s-leak leakline"><span class="slab">本应是参数3</span><div class="sval">b7f2c000 ← libc 基址被读</div></div>
  </div>
  <div class="col" style="gap:10px; max-width:230px;">
    <div class="out">输出：7ffc9a20 deadbeef b7f2c000</div>
    <div class="ssub" style="text-align:left;">%p/%x 是<strong style="color:${C.amber};">任意栈读</strong>原语 —— ASLR、Canary 全被泄露</div>
  </div>
</div>`,
    ),
  },
  {
    title: "%n：把「已输出字符数」写回内存",
    description:
      "%n 是格式化家族里最危险的成员：它把「到目前为止输出的字符数」写入对应参数指向的地址。参数槽里放一个地址，输出流就变成一支笔——配合 %x 的读，攻击者先泄露目标地址，再用 %n 向它写入数值。",
    html: scene(
      STK_CSS +
      `
.wr { color:${C.red}; font-size:20px; animation:kflow 1.2s ease-in-out infinite; }
.cnt { border:1px solid ${C.red}; background:#FF525214; border-radius:10px; padding:8px 16px; text-align:center; font-family:monospace; }
.cnt .v { font-size:18px; color:${C.red}; font-weight:700; }
`,
      `
<div class="stitle mono">printf("AAAA%n", &amp;target);</div>
<div class="row" style="gap:30px; align-items:center;">
  <div class="col" style="gap:10px; align-items:center;">
    <div class="cnt"><div class="hi">已输出字符数</div><div class="v">4</div></div>
    <div class="wr">↓ 写回</div>
    <div class="stk" style="width:280px;">
      <div class="srow s-tgt"><span class="slab">&amp;target</span><div class="sval">4 ← 被写入！</div></div>
      <div class="srow"><span class="slab">相邻变量</span><div class="sval hi">未动</div></div>
    </div>
  </div>
  <div class="ssub" style="text-align:left; max-width:240px;">
    输出 4 个字符 → %n 把 <span class="mono" style="color:${C.red};">4</span> 存进 target。<br/><br/>
    参数槽里的<strong style="color:${C.red};">地址本身可控</strong>（输入就放在栈上），于是"写哪里、写什么"都由攻击者决定 —— 任意地址写的雏形。
  </div>
</div>`,
    ),
  },
  {
    title: "构造任意写：%Nc 垫字数 + %n 落笔",
    description:
      "想写入任意值 V，只需先输出恰好 V 个字符：%Vc 用宽度控制一次性垫够字数，%n 随后把 V 写进目标。经典布局把目标地址嵌在格式串里（就在栈上），用 %8$n 这类直接参数访问精确定位。写一个字节用 %hhn，分四次写即可得到任意 32 位值。",
    html: scene(
      STK_CSS +
      `
.fbar { display:flex; height:26px; border-radius:6px; overflow:hidden; width:420px; font-family:monospace; font-size:11px; }
.fseg { display:flex; align-items:center; justify-content:center; }
`,
      `
<div class="stitle mono">[地址×4] + "%104c%8$hhn…" <span class="hi" style="font-size:11px;">// 写入 0x68 到目标低字节</span></div>
<div class="col" style="gap:14px; align-items:center;">
  <div class="fbar">
    <div class="fseg" style="width:30%; background:#FF525222; color:${C.red}; border:1px solid ${C.red}55;">目标地址 ×4（在栈上）</div>
    <div class="fseg" style="width:40%; background:#FFB30018; color:${C.amber}; border:1px solid ${C.amber}44;">%104c 垫到 0x68 字符</div>
    <div class="fseg" style="width:30%; background:#a855f722; color:${C.purple}; border:1px solid ${C.purple}44;">%8$hhn 写低字节</div>
  </div>
  <div class="stk" style="width:420px;">
    <div class="srow s-fmt"><span class="slab">fmt / 输入</span><div class="sval">[addr][addr+1][addr+2][addr+3]%104c%8$hhn…</div></div>
    <div class="srow s-tgt"><span class="slab">目标 GOT 表项</span><div class="sval">低字节 → <span style="color:${C.red};">0x68</span>，其余三字节依次写</div></div>
  </div>
  <div class="ssub">四次 %hhn 拼出完整地址 → 把 GOT 中 printf 改成 <span class="mono" style="color:${C.red};">system</span>，下次调用即 getshell</div>
</div>`,
    ),
  },
  {
    title: "后果与防线：让格式串不可控",
    description:
      "格式化字符串把'读栈'和'写任意地址'两个原语打包送出，足以独立完成从信息泄露到控制流劫持的完整利用链。但它的根因只有一个：用户输入被当成了格式串。防线因此非常直接——格式串常量必须写死在代码里，编译器 -Wformat-security 会把 printf(user) 直接判为错误。",
    html: scene(
      `
.chain { display:flex; align-items:center; gap:8px; font-family:monospace; font-size:12px; flex-wrap:wrap; justify-content:center; }
.chain .node { padding:7px 12px; border-radius:8px; border:1px solid ${C.red}66; background:#FF525212; color:${C.red}; }
.chain .arr { color:${C.dim}; }
.def { display:flex; gap:14px; }
.dcard { width:180px; border:1px solid ${C.green}55; background:#00C9A710; border-radius:12px; padding:12px 14px; }
.dcard h5 { font-size:13px; color:${C.green}; margin-bottom:6px; }
.dcard p { font-size:11px; color:${C.dim}; line-height:1.6; }
.dcard .mono { color:${C.text}; font-size:10px; }
`,
      `
<div class="stitle">一条链走通 RCE，一行规范彻底关闭</div>
<div class="chain">
  <span class="node">%x 泄露 canary/libc</span><span class="arr">→</span>
  <span class="node">%n 写 GOT/返回地址</span><span class="arr">→</span>
  <span class="node">printf→system</span><span class="arr">→</span>
  <span class="node" style="background:${C.red}; color:#fff;">Shell</span>
</div>
<div class="def">
  <div class="dcard"><h5>格式串常量化</h5><p>永远写 printf("%s", input)，绝不写 printf(input) —— 用户数据只做数据</p><div class="mono">printf("%s", buf);</div></div>
  <div class="dcard"><h5>编译期检查</h5><p>-Wformat-security 把非常量格式串判为告警/错误；FORTIFY 用 __printf_chk 拦 %n</p><div class="mono">-Werror=format-security</div></div>
  <div class="dcard"><h5>FORTIFY_SOURCE</h5><p>运行时校验：非常量格式串中出现 %n 且位于可写内存时直接中止程序</p><div class="mono">-D_FORTIFY_SOURCE=2</div></div>
</div>`,
    ),
  },
];

export const formatStringAnim = pack({
  title: "格式化字符串原理 — %x 读栈、%n 落笔的任意写",
  autoPlay: true,
  steps,
});
