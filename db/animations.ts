/* 知识原子交互动画数据 — 分步模式
 * 每个动画是自包含的 HTML，在 iframe 中运行。
 * 使用深色主题 (#0a1628)，与系统一致。
 */

export const sqlInjectionAnimation = JSON.stringify({
  title: "SQL注入 — 从输入到数据库执行",
  steps: [
    {
      title: "正常查询流程",
      description: "用户输入普通用户名，后端拼接SQL并执行。代码使用字符串拼接，这是漏洞根源。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;}
.title {font-size:18px;font-weight:bold;color:#00E5FF;margin-bottom:12px;text-align:center;}
.browser {width:520px;height:240px;background:#111a2a;border:1px solid #1E3A5F;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #1E3A5F;display:flex;align-items:center;padding:0 12px;gap:6px;}
.dot {width:10px;height:10px;border-radius:50%;}
.dot-r {background:#FF5252;} .dot-y {background:#FFB300;} .dot-g {background:#22c55e;}
.url {flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#94a3b8;display:flex;align-items:center;padding:0 10px;font-family:monospace;}
.browser-body {flex:1;padding:20px;display:flex;flex-direction:column;gap:16px;}
.input-row {display:flex;gap:8px;align-items:center;}
.label {font-size:13px;color:#E0E8F0;width:70px;}
.input-box {flex:1;height:36px;border:1px solid #334155;border-radius:8px;background:#0f172a;color:#22c55e;padding:0 12px;font-size:14px;font-family:monospace;display:flex;align-items:center;}
.btn {height:36px;padding:0 20px;background:#1E3A5F;color:#E0E8F0;border:none;border-radius:8px;font-size:13px;cursor:pointer;}
.server {width:520px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:16px;}
.code-label {font-size:11px;color:#7A8BA5;text-transform:uppercase;margin-bottom:8px;letter-spacing:1px;}
.code-block {font-family:monospace;font-size:13px;color:#E0E8F0;line-height:1.6;}
.code-block .str {color:#22c55e;}
.code-block .var {color:#FFB300;}
.arrow {display:flex;align-items:center;justify-content:center;gap:8px;color:#00E5FF;font-size:13px;animation:bounce 1.5s ease-in-out infinite;}
@keyframes bounce {0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}
.packet {width:100px;height:28px;background:#00E5FF20;border:1px solid #00E5FF;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;color:#00E5FF;font-family:monospace;}
</style></head><body>
<div class="title">正常查询流程</div>
<div class="browser">
  <div class="browser-header"><div class="dot dot-r"></div><div class="dot dot-y"></div><div class="dot dot-g"></div><div class="url">https://bank.com/login</div></div>
  <div class="browser-body">
    <div class="input-row"><span class="label">用户名</span><div class="input-box">alice</div></div>
    <div class="input-row"><span class="label">密码</span><div class="input-box">••••••</div></div>
    <div style="text-align:right;margin-top:8px;"><button class="btn">登录</button></div>
  </div>
</div>
<div class="arrow"><div class="packet">POST /login</div><span>→</span></div>
<div class="server">
  <div class="code-label">后端代码 (PHP)</div>
  <div class="code-block">
<span class="var">$sql</span> = <span class="str">"SELECT * FROM users WHERE username='alice' AND password='...'"</span>;<br/>
<span class="var">$result</span> = mysqli_query(<span class="var">$conn</span>, <span class="var">$sql</span>);
  </div>
</div>
</body></html>`
    },
    {
      title: "恶意注入攻击",
      description: "攻击者输入 ' OR '1'='1，闭合前面的单引号，使WHERE条件恒成立。SQL结构被篡改，返回所有用户数据。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;}
.title {font-size:18px;font-weight:bold;color:#FF5252;margin-bottom:8px;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.browser {width:540px;background:#111a2a;border:1px solid #FF525250;border-radius:12px;overflow:hidden;}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #FF525240;display:flex;align-items:center;padding:0 12px;gap:6px;}
.browser-body {padding:16px;}
.input-row {display:flex;gap:8px;align-items:center;margin-bottom:12px;}
.label {font-size:13px;color:#E0E8F0;width:70px;}
.input-box {flex:1;height:36px;border:1px solid #FF5252;border-radius:8px;background:#FF525210;color:#FF5252;padding:0 12px;font-size:14px;font-family:monospace;display:flex;align-items:center;animation:flash 0.5s ease 3;}
@keyframes flash {0%,100%{border-color:#FF5252;}50%{border-color:#FFB300;}}
.btn {height:36px;padding:0 20px;background:#FF525230;color:#FF5252;border:1px solid #FF5252;border-radius:8px;font-size:13px;}
.sql-flow {width:540px;}
.sql-line {display:flex;align-items:center;gap:4px;font-family:monospace;font-size:13px;line-height:2;padding:4px 12px;border-radius:8px;}
.sql-line .safe {color:#22c55e;background:#22c55e15;padding:2px 6px;border-radius:4px;}
.sql-line .danger {color:#FF5252;background:#FF525215;padding:2px 6px;border-radius:4px;border:1px solid #FF525230;animation:pulse 1s ease-in-out infinite;}
@keyframes pulse {0%,100%{opacity:1;}50%{opacity:0.6;}}
.result-box {width:540px;border:1px solid #FF525250;border-radius:12px;background:#111a2a;padding:16px;}
.result-label {font-size:11px;color:#FF5252;text-transform:uppercase;margin-bottom:10px;letter-spacing:1px;}
.result-row {display:flex;gap:12px;padding:6px 0;font-size:13px;color:#E0E8F0;border-bottom:1px solid #1E3A5F;}
.result-row:last-child {border-bottom:none;}
.result-row .col {flex:1;}
.result-row .col-id {color:#FFB300;width:40px;flex:none;}
</style></head><body>
<div class="title">恶意注入攻击</div>
<div class="subtitle">攻击者输入 <code style="color:#FF5252;font-family:monospace;">' OR '1'='1</code>，闭合前面的单引号</div>
<div class="browser">
  <div class="browser-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#94a3b8;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://bank.com/login</div></div>
  <div class="browser-body">
    <div class="input-row"><span class="label">用户名</span><div class="input-box">' OR '1'='1</div></div>
  </div>
</div>
<div class="sql-flow">
  <div class="sql-line" style="margin-bottom:4px;color:#7A8BA5;font-size:11px;">后端拼接的SQL语句：</div>
  <div class="sql-line"><span class="safe">SELECT * FROM users WHERE username='</span><span class="danger">' OR '1'='1</span><span class="safe">' AND password='...'</span></div>
</div>
<div class="result-box">
  <div class="result-label">⚠ 数据库返回了所有用户 (WHERE 条件恒为真)</div>
  <div class="result-row"><span class="col-id">1</span><span class="col">admin</span><span class="col">admin@bank.com</span></div>
  <div class="result-row"><span class="col-id">2</span><span class="col">alice</span><span class="col">alice@gmail.com</span></div>
  <div class="result-row"><span class="col-id">3</span><span class="col">bob</span><span class="col">bob@corp.com</span></div>
</div>
</body></html>`
    },
    {
      title: "参数化查询防御",
      description: "使用预编译语句（PreparedStatement），用户输入被当作纯参数值，不再参与SQL解析。攻击者的 ' OR '1'='1 被当作普通字符串处理。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;}
.title {font-size:18px;font-weight:bold;color:#22c55e;margin-bottom:8px;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.compare {display:flex;gap:24px;width:700px;}
.card {flex:1;border:1px solid;border-radius:12px;background:#111a2a;padding:16px;}
.card-left {border-color:#FF525250;}
.card-right {border-color:#22c55e50;}
.card-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;}
.card-left .card-label {color:#FF5252;}
.card-right .card-label {color:#22c55e;}
.code {font-family:monospace;font-size:12px;color:#E0E8F0;line-height:1.8;}
.code .bad {color:#FF5252;}
.code .good {color:#22c55e;}
.code .kw {color:#FFB300;}
.code .str {color:#94a3b8;}
.divider {width:1px;background:#334155;}
.shield {width:120px;height:120px;position:relative;}
.shield svg {width:100%;height:100%;}
.shield-text {position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:bold;color:#22c55e;}
.result {display:flex;align-items:center;gap:8px;font-size:13px;color:#E0E8F0;}
.result .ok {color:#22c55e;font-weight:bold;}
</style></head><body>
<div class="title">参数化查询 — 防御SQL注入</div>
<div class="subtitle">预编译语句将输入视为参数，而非SQL代码的一部分</div>
<div class="compare">
  <div class="card card-left">
    <div class="card-label">❌ 字符串拼接（有漏洞）</div>
    <div class="code">
<span class="kw">$sql</span> = <span class="str">"SELECT * FROM users WHERE username='"</span><br/>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span class="bad">. $username</span> . <span class="str">"' AND password='"</span> . <span class="bad">$password</span> . <span class="str">"'"</span>;
    </div>
  </div>
  <div class="divider"></div>
  <div class="card card-right">
    <div class="card-label">✅ 参数化查询（安全）</div>
    <div class="code">
<span class="kw">$stmt</span> = <span class="good">$pdo->prepare</span>(<span class="str">"SELECT * FROM users WHERE username=? AND password=?"</span>);<br/>
<span class="kw">$stmt</span>-><span class="good">execute</span>([<span class="bad">$username</span>, <span class="bad">$password</span>]);
    </div>
  </div>
</div>
<div class="shield">
  <svg viewBox="0 0 100 120"><path d="M50 5 L90 20 L90 55 Q90 95 50 115 Q10 95 10 55 L10 20 Z" fill="none" stroke="#22c55e" stroke-width="2" stroke-dasharray="4,2"/><path d="M50 5 L90 20 L90 55 Q90 95 50 115 Q10 95 10 55 L10 20 Z" fill="#22c55e10"/></svg>
  <div class="shield-text">SQL 注入<br/>无法突破</div>
</div>
<div class="result"><span class="ok">✓</span> 即使用户输入 ' OR '1'='1，数据库也会将其当作普通字符串参数处理</div>
</body></html>`
    }
  ]
});

export const xssAnimation = JSON.stringify({
  title: "XSS攻击 — 浏览器端的恶意脚本执行",
  steps: [
    {
      title: "正常评论提交",
      description: "用户在评论区输入纯文本，后端存储时未做过滤，前端展示时也未做编码。看似正常，但这埋下了安全隐患。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.browser {width:400px;background:#111a2a;border:1px solid #1E3A5F;border-radius:12px;overflow:hidden;}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #1E3A5F;display:flex;align-items:center;padding:0 12px;gap:6px;}
.browser-body {padding:20px;}
.page-title {font-size:16px;font-weight:bold;color:#E0E8F0;margin-bottom:16px;}
.comment-area {border-top:1px solid #1E3A5F;padding-top:16px;}
.comment-title {font-size:13px;color:#94a3b8;margin-bottom:10px;}
.comment-form {display:flex;gap:8px;margin-bottom:16px;}
.comment-input {flex:1;height:36px;border:1px solid #334155;border-radius:8px;background:#0f172a;color:#E0E8F0;padding:0 12px;font-size:13px;}
.comment-btn {height:36px;padding:0 16px;background:#1E3A5F;color:#E0E8F0;border:none;border-radius:8px;font-size:13px;}
.comment-list {display:flex;flex-direction:column;gap:10px;}
.comment-item {background:#0f172a;border-radius:8px;padding:12px;border:1px solid #1E3A5F;}
.comment-user {font-size:12px;color:#FFB300;font-weight:600;margin-bottom:4px;}
.comment-text {font-size:13px;color:#E0E8F0;}
.arrow {font-size:28px;color:#00E5FF;animation:slide 1.5s ease-in-out infinite;}
@keyframes slide {0%,100%{transform:translateX(0);}50%{transform:translateX(6px);}}
.server {width:300px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:16px;}
.server-label {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.server-data {font-family:monospace;font-size:12px;color:#94a3b8;background:#0f172a;border-radius:6px;padding:10px;line-height:1.6;}
.server-data .field {color:#FFB300;}
</style></head><body>
<div class="browser">
  <div class="browser-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#94a3b8;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://social.com/post/42</div></div>
  <div class="browser-body">
    <div class="page-title">精彩文章：Web安全入门</div>
    <div class="comment-area">
      <div class="comment-title">评论区</div>
      <div class="comment-form"><input class="comment-input" value="写得真好！" readonly/><button class="comment-btn">发布</button></div>
      <div class="comment-list">
        <div class="comment-item"><div class="comment-user">@alice</div><div class="comment-text">非常有帮助！</div></div>
      </div>
    </div>
  </div>
</div>
<div class="arrow">→</div>
<div class="server">
  <div class="server-label">数据库存储</div>
  <div class="server-data">{<br/>&nbsp;&nbsp;<span class="field">"user"</span>: "alice",<br/>&nbsp;&nbsp;<span class="field">"content"</span>: <span style="color:#22c55e;">"写得真好！"</span><br/>}</div>
</div>
</body></html>`
    },
    {
      title: "恶意脚本注入",
      description: "攻击者在评论区输入 <script>alert('XSS')</script>。后端未过滤，前端直接渲染到DOM，浏览器执行了这段恶意脚本。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.browser {width:400px;background:#111a2a;border:1px solid #FF525250;border-radius:12px;overflow:hidden;position:relative;}
.browser::after {content:'';position:absolute;top:0;left:0;right:0;bottom:0;border:2px solid #FF5252;border-radius:12px;pointer-events:none;animation:flash 1s ease-in-out infinite;}
@keyframes flash {0%,100%{opacity:0.3;}50%{opacity:1;}}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #FF525240;display:flex;align-items:center;padding:0 12px;gap:6px;}
.browser-body {padding:20px;}
.page-title {font-size:16px;font-weight:bold;color:#E0E8F0;margin-bottom:16px;}
.comment-area {border-top:1px solid #1E3A5F;padding-top:16px;}
.comment-form {display:flex;gap:8px;margin-bottom:16px;}
.comment-input {flex:1;height:36px;border:1px solid #FF5252;border-radius:8px;background:#FF525210;color:#FF5252;padding:0 12px;font-size:13px;font-family:monospace;}
.comment-btn {height:36px;padding:0 16px;background:#FF525230;color:#FF5252;border:1px solid #FF5252;border-radius:8px;font-size:13px;}
.comment-list {display:flex;flex-direction:column;gap:10px;}
.comment-item {background:#0f172a;border-radius:8px;padding:12px;border:1px solid #1E3A5F;}
.comment-item.danger {border:1px solid #FF5252;background:#FF525210;animation:shake 0.5s ease-in-out;}
@keyframes shake {0%,100%{transform:translateX(0);}25%{transform:translateX(-4px);}75%{transform:translateX(4px);}}
.comment-user {font-size:12px;color:#FFB300;font-weight:600;margin-bottom:4px;}
.comment-text {font-size:13px;color:#E0E8F0;}
.comment-text .tag {color:#FF5252;font-family:monospace;background:#FF525220;padding:1px 4px;border-radius:3px;}
.alert-box {position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#FF5252;color:#fff;padding:16px 24px;border-radius:12px;font-size:14px;font-weight:bold;z-index:10;box-shadow:0 8px 32px rgba(255,82,82,0.4);animation:pop 0.5s ease-out;}
@keyframes pop {0%{transform:translate(-50%,-50%) scale(0);}100%{transform:translate(-50%,-50%) scale(1);}}
.arrow {font-size:28px;color:#FF5252;animation:slide 1.5s ease-in-out infinite;}
.server {width:300px;border:1px solid #FF525250;border-radius:12px;background:#111a2a;padding:16px;}
.server-label {font-size:11px;color:#FF5252;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.server-data {font-family:monospace;font-size:12px;color:#94a3b8;background:#0f172a;border-radius:6px;padding:10px;line-height:1.6;}
.server-data .field {color:#FFB300;}
.server-data .danger {color:#FF5252;}
</style></head><body>
<div class="browser">
  <div class="browser-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#94a3b8;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://social.com/post/42</div></div>
  <div class="browser-body">
    <div class="page-title">精彩文章：Web安全入门</div>
    <div class="comment-area">
      <div class="comment-form"><input class="comment-input" value="<script>alert('XSS')</script>" readonly/><button class="comment-btn">发布</button></div>
      <div class="comment-list">
        <div class="comment-item danger">
          <div class="comment-user">@evil_hacker</div>
          <div class="comment-text">这篇文章不错... <span class="tag">&lt;script&gt;alert('XSS')&lt;/script&gt;</span></div>
        </div>
      </div>
    </div>
  </div>
  <div class="alert-box">⚠ 浏览器弹窗：XSS</div>
</div>
<div class="arrow">→</div>
<div class="server">
  <div class="server-label">数据库存储</div>
  <div class="server-data">{<br/>&nbsp;&nbsp;<span class="field">"user"</span>: "evil_hacker",<br/>&nbsp;&nbsp;<span class="field">"content"</span>: <span class="danger">"&lt;script&gt;alert('XSS')&lt;/script&gt;"</span><br/>}</div>
</div>
</body></html>`
    },
    {
      title: "防御机制 — 输出编码 + CSP",
      description: "防御XSS的核心是对输出进行HTML编码（< → &lt;），使浏览器不会将其解析为标签。配合CSP策略（Content-Security-Policy）限制脚本来源，形成多层防御。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;}
.title {font-size:18px;font-weight:bold;color:#22c55e;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.layers {display:flex;flex-direction:column;gap:12px;width:560px;}
.layer {border-radius:12px;padding:16px;display:flex;align-items:center;gap:16px;position:relative;overflow:hidden;}
.layer-1 {background:#111a2a;border:1px solid #FFB30040;}
.layer-2 {background:#111a2a;border:1px solid #00E5FF40;}
.layer-3 {background:#111a2a;border:1px solid #22c55e40;}
.layer-num {width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold;color:#fff;flex-shrink:0;}
.layer-1 .layer-num {background:#FFB300;}
.layer-2 .layer-num {background:#00E5FF;}
.layer-3 .layer-num {background:#22c55e;}
.layer-content {flex:1;}
.layer-title {font-size:14px;font-weight:600;color:#E0E8F0;margin-bottom:4px;}
.layer-desc {font-size:12px;color:#94a3b8;}
.layer-code {font-family:monospace;font-size:11px;color:#94a3b8;background:#0a1628;border-radius:6px;padding:8px 12px;margin-top:8px;}
.layer-code .kw {color:#FFB300;}
.layer-code .good {color:#22c55e;}
.arrow-down {text-align:center;color:#334155;font-size:20px;}
.result {font-size:13px;color:#22c55e;background:#22c55e15;border:1px solid #22c55e40;border-radius:8px;padding:10px 16px;}
</style></head><body>
<div class="title">XSS 三层防御体系</div>
<div class="subtitle">输入过滤 + 输出编码 + 安全策略</div>
<div class="layers">
  <div class="layer layer-1">
    <div class="layer-num">1</div>
    <div class="layer-content">
      <div class="layer-title">输入过滤</div>
      <div class="layer-desc">在接收用户输入时，移除或转义危险字符</div>
      <div class="layer-code"><span class="kw">preg_replace</span>(<span class="good">'/[<>'"/]/'</span>, '', <span class="kw">$input</span>)</div>
    </div>
  </div>
  <div class="arrow-down">↓</div>
  <div class="layer layer-2">
    <div class="layer-num">2</div>
    <div class="layer-content">
      <div class="layer-title">输出编码</div>
      <div class="layer-desc">展示到页面时，将 < 转义为 &amp;lt;，浏览器不会将其解析为标签</div>
      <div class="layer-code"><span class="kw">htmlspecialchars</span>(<span class="kw">$content</span>, <span class="good">ENT_QUOTES</span>, <span class="good">'UTF-8'</span>)</div>
    </div>
  </div>
  <div class="arrow-down">↓</div>
  <div class="layer layer-3">
    <div class="layer-num">3</div>
    <div class="layer-content">
      <div class="layer-title">CSP 策略</div>
      <div class="layer-desc">HTTP响应头限制脚本来源，阻止内联脚本执行</div>
      <div class="layer-code"><span class="kw">Content-Security-Policy</span>: <span class="good">script-src 'self'</span></div>
    </div>
  </div>
</div>
<div class="result">✓ 即使攻击者注入 &lt;script&gt;，浏览器会将其显示为纯文本，不会执行</div>
</body></html>`
    }
  ]
});

export const csrfAnimation = JSON.stringify({
  title: "CSRF — 跨站请求伪造攻击链",
  steps: [
    {
      title: "用户登录银行网站",
      description: "用户在 bank.com 登录，浏览器保存了 Session Cookie。此时用户在其他标签页打开了一个恶意网站。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:60px;}
.browser {width:380px;background:#111a2a;border:1px solid #1E3A5F;border-radius:12px;overflow:hidden;}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #1E3A5F;display:flex;align-items:center;padding:0 12px;gap:6px;}
.browser-body {padding:20px;}
.bank-title {font-size:16px;font-weight:bold;color:#E0E8F0;margin-bottom:12px;}
.bank-info {font-size:13px;color:#94a3b8;margin-bottom:16px;}
.balance {font-size:28px;font-weight:bold;color:#00E5FF;margin-bottom:8px;}
.balance-label {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;}
.cookie-tag {display:inline-flex;align-items:center;gap:4px;background:#FFB30020;border:1px solid #FFB300;border-radius:6px;padding:4px 10px;font-size:11px;color:#FFB300;font-family:monospace;margin-top:12px;}
</style></head><body>
<div class="browser">
  <div class="browser-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#00E5FF;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://bank.com/dashboard</div></div>
  <div class="browser-body">
    <div class="bank-title">🏦 安全银行</div>
    <div class="bank-info">欢迎回来，Alice！</div>
    <div class="balance">¥ 100,000</div>
    <div class="balance-label">账户余额</div>
    <div class="cookie-tag">🍪 Cookie: sessionId=abc123 (已登录)</div>
  </div>
</div>
</body></html>`
    },
    {
      title: "恶意网站构造伪造请求",
      description: "攻击者在 evil.com 放置了一个隐蔽的表单，自动提交到 bank.com/transfer。用户访问时，表单会自动执行。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.evil-site {width:380px;background:#111a2a;border:1px solid #FF525250;border-radius:12px;overflow:hidden;position:relative;}
.evil-site::before {content:'⚠ 恶意网站';position:absolute;top:8px;right:12px;font-size:10px;color:#FF5252;background:#FF525220;padding:2px 8px;border-radius:4px;z-index:1;}
.evil-header {height:36px;background:#0f172a;border-bottom:1px solid #FF525240;display:flex;align-items:center;padding:0 12px;gap:6px;}
.evil-body {padding:20px;}
.evil-title {font-size:14px;color:#E0E8F0;margin-bottom:8px;}
.evil-content {font-size:12px;color:#94a3b8;line-height:1.6;}
.hidden-form {margin-top:16px;padding:12px;background:#FF525210;border:1px dashed #FF5252;border-radius:8px;}
.hidden-label {font-size:11px;color:#FF5252;margin-bottom:8px;}
.form-row {display:flex;gap:8px;margin-bottom:6px;align-items:center;}
.form-label {font-size:11px;color:#7A8BA5;width:50px;}
.form-value {flex:1;height:24px;background:#0a1628;border:1px solid #334155;border-radius:4px;font-size:11px;color:#FF5252;padding:0 8px;display:flex;align-items:center;font-family:monospace;}
.submit-btn {width:100%;height:28px;background:#FF525230;color:#FF5252;border:1px solid #FF5252;border-radius:4px;font-size:11px;margin-top:8px;}
.arrow {display:flex;flex-direction:column;align-items:center;gap:4px;}
.arrow-line {width:2px;height:40px;background:#FF5252;}
.arrow-head {font-size:20px;color:#FF5252;}
.target {width:280px;border:1px solid #00E5FF40;border-radius:12px;background:#111a2a;padding:16px;}
.target-label {font-size:11px;color:#00E5FF;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.target-url {font-family:monospace;font-size:12px;color:#E0E8F0;background:#0a1628;border-radius:6px;padding:8px 12px;}
</style></head><body>
<div class="evil-site">
  <div class="evil-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#FF5252;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://evil.com/prize</div></div>
  <div class="evil-body">
    <div class="evil-title">🎉 恭喜！您已中奖！</div>
    <div class="evil-content">点击下方按钮领取奖品...</div>
    <div class="hidden-form">
      <div class="hidden-label">隐藏的自动提交表单</div>
      <div class="form-row"><span class="form-label">to</span><div class="form-value">attacker_account</div></div>
      <div class="form-row"><span class="form-label">amount</span><div class="form-value">100000</div></div>
      <button class="submit-btn">自动提交（用户不可见）</button>
    </div>
  </div>
</div>
<div class="arrow"><div class="arrow-line"></div><div class="arrow-head">→</div></div>
<div class="target">
  <div class="target-label">伪造请求目标</div>
  <div class="target-url">POST https://bank.com/transfer</div>
</div>
</body></html>`
    },
    {
      title: "浏览器自动带上Cookie",
      description: "浏览器发送请求时，会自动带上 bank.com 的 Cookie。后端验证Cookie通过，但无法识别请求是否来自用户的真实意愿。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:30px;}
.flow {display:flex;flex-direction:column;gap:16px;align-items:center;}
.step {display:flex;align-items:center;gap:16px;}
.step-box {border:1px solid;border-radius:12px;padding:16px;background:#111a2a;min-width:220px;}
.step-box.user {border-color:#FFB30040;}
.step-box.browser {border-color:#00E5FF40;}
.step-box.server {border-color:#FF525240;}
.step-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.step-box.user .step-label {color:#FFB300;}
.step-box.browser .step-label {color:#00E5FF;}
.step-box.server .step-label {color:#FF5252;}
.step-content {font-size:13px;color:#E0E8F0;}
.packet {display:flex;align-items:center;gap:8px;}
.packet-box {background:#0a1628;border:1px solid #1E3A5F;border-radius:8px;padding:10px 14px;font-family:monospace;font-size:11px;color:#94a3b8;line-height:1.6;}
.packet-box .header {color:#FFB300;}
.packet-box .body {color:#E0E8F0;}
.packet-box .cookie {color:#22c55e;}
.arrow-v {font-size:20px;color:#334155;}
.result {width:280px;border:1px solid #FF525250;border-radius:12px;background:#FF525210;padding:16px;}
.result-title {font-size:13px;color:#FF5252;font-weight:bold;margin-bottom:8px;}
.result-text {font-size:12px;color:#E0E8F0;line-height:1.6;}
</style></head><body>
<div class="flow">
  <div class="step">
    <div class="step-box user">
      <div class="step-label">用户</div>
      <div class="step-content">访问 evil.com<br/>点击了"领取奖品"</div>
    </div>
  </div>
  <div class="arrow-v">↓</div>
  <div class="step">
    <div class="packet">
      <div class="packet-box">
        <div class="header">POST /transfer HTTP/1.1</div>
        <div class="header">Host: bank.com</div>
        <div class="cookie">Cookie: sessionId=abc123</div>
        <div style="height:4px;"></div>
        <div class="body">to=attacker&amount=100000</div>
      </div>
    </div>
  </div>
  <div class="arrow-v">↓</div>
  <div class="step">
    <div class="step-box server">
      <div class="step-label">银行服务器</div>
      <div class="step-content">Cookie 验证通过<br/>执行转账 ¥100,000</div>
    </div>
  </div>
</div>
<div class="result">
  <div class="result-title">⚠ 攻击成功</div>
  <div class="result-text">服务器只看到合法的 Cookie，无法区分请求是用户主动发起还是被恶意网站诱导。银行防御缺失：没有 CSRF Token 验证。</div>
</div>
</body></html>`
    },
    {
      title: "防御 — Token + SameSite Cookie",
      description: "CSRF防御的核心是让服务器能验证请求来源。CSRF Token 是每次请求前服务器生成的随机值，恶意网站无法获取。SameSite Cookie 限制第三方网站发送 Cookie。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;}
.title {font-size:18px;font-weight:bold;color:#22c55e;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.compare {display:flex;gap:24px;width:640px;}
.card {flex:1;border:1px solid;border-radius:12px;background:#111a2a;padding:16px;}
.card-vuln {border-color:#FF525250;}
.card-safe {border-color:#22c55e50;}
.card-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;}
.card-vuln .card-label {color:#FF5252;}
.card-safe .card-label {color:#22c55e;}
.code {font-family:monospace;font-size:12px;color:#E0E8F0;line-height:1.8;}
.code .kw {color:#FFB300;}
.code .good {color:#22c55e;}
.code .bad {color:#FF5252;}
.code .str {color:#94a3b8;}
.shield {display:flex;align-items:center;gap:12px;background:#22c55e15;border:1px solid #22c55e40;border-radius:8px;padding:12px 16px;}
.shield-icon {width:32px;height:32px;border-radius:50%;background:#22c55e20;border:1px solid #22c55e;display:flex;align-items:center;justify-content:center;font-size:16px;color:#22c55e;}
.shield-text {font-size:13px;color:#E0E8F0;}
</style></head><body>
<div class="title">CSRF 防御双重验证</div>
<div class="subtitle">CSRF Token 验证 + SameSite Cookie 属性</div>
<div class="compare">
  <div class="card card-vuln">
    <div class="card-label">❌ 无 Token 的表单</div>
    <div class="code">
&lt;form action="/transfer" method="POST"&gt;<br/>
&nbsp;&nbsp;&lt;input name="to" value="attacker"/&gt;<br/>
&nbsp;&nbsp;&lt;input name="amount" value="100000"/&gt;<br/>
&nbsp;&nbsp;&lt;button type="submit"&gt;提交&lt;/button&gt;<br/>
&lt;/form&gt;
    </div>
  </div>
  <div class="card card-safe">
    <div class="card-label">✅ 带 Token 的表单</div>
    <div class="code">
&lt;form action="/transfer" method="POST"&gt;<br/>
&nbsp;&nbsp;&lt;input type="hidden" name="<span class="good">csrf_token</span>" value="<span class="good">a1b2c3d4</span>"/&gt;<br/>
&nbsp;&nbsp;&lt;input name="to" value="attacker"/&gt;<br/>
&nbsp;&nbsp;&lt;input name="amount" value="100000"/&gt;<br/>
&lt;/form&gt;
    </div>
  </div>
</div>
<div class="shield">
  <div class="shield-icon">🛡</div>
  <div class="shield-text">后端验证 <span style="color:#22c55e;font-family:monospace;">$_POST['csrf_token']</span> 是否与会话中的 Token 匹配。恶意网站无法获取 Token，请求被拦截。</div>
</div>
<div class="code" style="margin-top:4px;font-size:11px;color:#94a3b8;">
Set-Cookie: sessionId=abc123; <span style="color:#22c55e;">SameSite=Strict</span>  ← 浏览器在跨站请求中不发送此 Cookie
</div>
</body></html>`
    }
  ]
});

export const fileUploadAnimation = JSON.stringify({
  title: "文件上传漏洞 — 从校验绕过到服务器执行",
  steps: [
    {
      title: "前端校验的假象",
      description: "很多应用只在前端检查文件扩展名（如 .jpg），攻击者可以绕过前端校验，直接构造 POST 请求上传任意文件。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.browser {width:380px;background:#111a2a;border:1px solid #1E3A5F;border-radius:12px;overflow:hidden;}
.browser-header {height:36px;background:#0f172a;border-bottom:1px solid #1E3A5F;display:flex;align-items:center;padding:0 12px;gap:6px;}
.browser-body {padding:20px;}
.upload-title {font-size:14px;color:#E0E8F0;margin-bottom:12px;}
.upload-area {border:2px dashed #334155;border-radius:12px;padding:30px;text-align:center;}
.upload-area .icon {font-size:28px;margin-bottom:8px;}
.upload-area .text {font-size:12px;color:#94a3b8;}
.upload-area .types {font-size:11px;color:#7A8BA5;margin-top:4px;}
.arrow {font-size:28px;color:#FFB300;animation:slide 1.5s ease-in-out infinite;}
@keyframes slide {0%,100%{transform:translateX(0);}50%{transform:translateX(6px);}}
.request {width:320px;border:1px solid #FF525250;border-radius:12px;background:#111a2a;padding:16px;}
.request-label {font-size:11px;color:#FF5252;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.request-body {font-family:monospace;font-size:11px;color:#94a3b8;line-height:1.6;background:#0a1628;border-radius:6px;padding:10px;}
.request-body .boundary {color:#FFB300;}
.request-body .filename {color:#FF5252;}
.request-body .content {color:#E0E8F0;}
</style></head><body>
<div class="browser">
  <div class="browser-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div><div style="flex:1;height:24px;background:#0a1628;border-radius:6px;font-size:11px;color:#94a3b8;display:flex;align-items:center;padding:0 10px;font-family:monospace;">https://app.com/upload</div></div>
  <div class="browser-body">
    <div class="upload-title">上传头像</div>
    <div class="upload-area">
      <div class="icon">📤</div>
      <div class="text">拖拽文件到此处</div>
      <div class="types">仅支持: JPG, PNG, GIF</div>
    </div>
  </div>
</div>
<div class="arrow">→</div>
<div class="request">
  <div class="request-label">绕过前端，直接发送请求</div>
  <div class="request-body">
POST /upload HTTP/1.1<br/>
Content-Type: multipart/form-data;<br/>&nbsp;&nbsp;boundary=<span class="boundary">----WebKit</span><br/>
<br/>
<span class="boundary">------WebKit</span><br/>
Content-Disposition: form-data;<br/>&nbsp;&nbsp;name="file";<br/>&nbsp;&nbsp;filename="<span class="filename">shell.php</span>"<br/>
Content-Type: <span class="filename">image/jpeg</span><br/>
<br/>
<span class="content">&lt;?php system($_GET['cmd']); ?&gt;</span>
  </div>
</div>
</body></html>`
    },
    {
      title: "服务端校验绕过",
      description: "攻击者同时伪造扩展名和 MIME 类型。如果服务端只检查其中之一，就可以绕过。正确的做法是检查文件内容（Magic Bytes）、限制上传目录不可执行、重命名文件。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;}
.title {font-size:18px;font-weight:bold;color:#FF5252;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.checks {display:flex;gap:16px;width:660px;}
.check {flex:1;border:1px solid;border-radius:12px;background:#111a2a;padding:14px;}
.check-weak {border-color:#FF525240;}
.check-strong {border-color:#22c55e40;}
.check-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.check-weak .check-label {color:#FF5252;}
.check-strong .check-label {color:#22c55e;}
.check-items {display:flex;flex-direction:column;gap:8px;}
.check-item {display:flex;align-items:center;gap:8px;font-size:12px;color:#E0E8F0;}
.check-item .status {width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;}
.check-item .pass {background:#22c55e20;color:#22c55e;border:1px solid #22c55e;}
.check-item .fail {background:#FF525220;color:#FF5252;border:1px solid #FF5252;}
.check-item .warn {background:#FFB30020;color:#FFB300;border:1px solid #FFB300;}
.divider {width:1px;background:#334155;}
.flow {display:flex;align-items:center;gap:12px;}
.flow-box {border:1px solid #1E3A5F;border-radius:8px;padding:8px 12px;font-size:12px;color:#E0E8F0;}
.flow-arrow {font-size:16px;color:#00E5FF;}
.flow-box.danger {border-color:#FF5252;background:#FF525210;color:#FF5252;}
</style></head><body>
<div class="title">服务端校验对比</div>
<div class="subtitle">弱校验只检查扩展名，强校验多层验证</div>
<div class="checks">
  <div class="check check-weak">
    <div class="check-label">❌ 弱校验（可被绕过）</div>
    <div class="check-items">
      <div class="check-item"><div class="status pass">✓</div>扩展名检查 .jpg</div>
      <div class="check-item"><div class="status fail">✗</div>MIME 类型检查</div>
      <div class="check-item"><div class="status fail">✗</div>文件内容（Magic Bytes）</div>
      <div class="check-item"><div class="status fail">✗</div>上传目录权限限制</div>
    </div>
  </div>
  <div class="divider"></div>
  <div class="check check-strong">
    <div class="check-label">✅ 强校验（推荐）</div>
    <div class="check-items">
      <div class="check-item"><div class="status pass">✓</div>扩展名白名单</div>
      <div class="check-item"><div class="status pass">✓</div>MIME 类型验证</div>
      <div class="check-item"><div class="status pass">✓</div>Magic Bytes 检查 (FF D8 FF)</div>
      <div class="check-item"><div class="status pass">✓</div>上传目录不可执行</div>
      <div class="check-item"><div class="status pass">✓</div>重命名 + 随机文件名</div>
    </div>
  </div>
</div>
<div class="flow">
  <div class="flow-box">shell.php</div>
  <div class="flow-arrow">→</div>
  <div class="flow-box">扩展名 .jpg</div>
  <div class="flow-arrow">→</div>
  <div class="flow-box">MIME: image/jpeg</div>
  <div class="flow-arrow">→</div>
  <div class="flow-box danger">Magic Bytes: 3C 3F 70 68<br/>不是 JPG (FF D8 FF)</div>
  <div class="flow-arrow">→</div>
  <div class="flow-box" style="border-color:#22c55e;background:#22c55e10;color:#22c55e;">✗ 拦截</div>
</div>
</body></html>`
    },
    {
      title: "WebShell 执行与后果",
      description: "一旦上传成功，攻击者获得服务器命令执行权限。可以读取文件、上传更多恶意工具、横向移动。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.attack-chain {display:flex;flex-direction:column;gap:12px;align-items:center;}
.chain-item {display:flex;align-items:center;gap:16px;}
.chain-box {border:1px solid;border-radius:12px;padding:14px 18px;min-width:180px;text-align:center;}
.chain-box.upload {border-color:#FF5252;background:#FF525210;}
.chain-box.access {border-color:#FFB300;background:#FFB30010;}
.chain-box.shell {border-color:#FF5252;background:#FF525220;}
.chain-box.result {border-color:#FF5252;background:#FF525230;}
.chain-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;}
.chain-box.upload .chain-label {color:#FF5252;}
.chain-box.access .chain-label {color:#FFB300;}
.chain-box.shell .chain-label {color:#FF5252;}
.chain-box.result .chain-label {color:#FF5252;}
.chain-text {font-size:13px;color:#E0E8F0;}
.chain-arrow {font-size:20px;color:#334155;}
.terminal {width:400px;background:#0a0a0a;border:1px solid #334155;border-radius:12px;overflow:hidden;}
.terminal-header {height:32px;background:#1a1a1a;border-bottom:1px solid #333;display:flex;align-items:center;padding:0 12px;gap:6px;}
.terminal-body {padding:16px;font-family:monospace;font-size:12px;color:#22c55e;line-height:1.8;}
.terminal-body .prompt {color:#00E5FF;}
.terminal-body .cmd {color:#E0E8F0;}
.terminal-body .output {color:#94a3b8;}
.terminal-body .danger {color:#FF5252;}
</style></head><body>
<div class="attack-chain">
  <div class="chain-item">
    <div class="chain-box upload"><div class="chain-label">步骤 1</div><div class="chain-text">上传 WebShell</div></div>
  </div>
  <div class="chain-arrow">↓</div>
  <div class="chain-item">
    <div class="chain-box access"><div class="chain-label">步骤 2</div><div class="chain-text">访问上传URL</div></div>
  </div>
  <div class="chain-arrow">↓</div>
  <div class="chain-item">
    <div class="chain-box shell"><div class="chain-label">步骤 3</div><div class="chain-text">获得命令执行</div></div>
  </div>
  <div class="chain-arrow">↓</div>
  <div class="chain-item">
    <div class="chain-box result"><div class="chain-label">后果</div><div class="chain-text">数据泄露、服务器沦陷</div></div>
  </div>
</div>
<div class="terminal">
  <div class="terminal-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div></div>
  <div class="terminal-body">
    <div><span class="prompt">$</span> <span class="cmd">curl https://app.com/uploads/shell.php?cmd=whoami</span></div>
    <div class="output">www-data</div>
    <div><span class="prompt">$</span> <span class="cmd">curl "https://app.com/uploads/shell.php?cmd=cat /etc/passwd"</span></div>
    <div class="output">root:x:0:0:root:/root:/bin/bash</div>
    <div class="output">www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin</div>
    <div><span class="prompt">$</span> <span class="cmd">curl "https://app.com/uploads/shell.php?cmd=ls -la /var/www/"</span></div>
    <div class="danger">drwxr-xr-x  4 www-data www-data 4096 Jan 15 09:00 .</div>
    <div class="danger">drwxr-xr-x 18 root     root     4096 Jan 10 14:00 ..</div>
    <div class="danger">-rw-r--r--  1 www-data www-data 2048 Jan 15 09:00 config.php</div>
  </div>
</div>
</body></html>`
    }
  ]
});

export const fuzzingAnimation = JSON.stringify({
  title: "Fuzzing — 从种子输入到崩溃发现",
  steps: [
    {
      title: "正常程序处理输入",
      description: "目标程序接收结构化输入，解析并处理。如果输入格式不正确，程序应该优雅地拒绝。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.input-box {width:300px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:20px;}
.input-label {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;}
.input-data {font-family:monospace;font-size:13px;color:#E0E8F0;line-height:1.8;background:#0a1628;border-radius:8px;padding:14px;}
.input-data .field {color:#FFB300;}
.input-data .val {color:#22c55e;}
.arrow {display:flex;flex-direction:column;align-items:center;gap:4px;}
.arrow-line {width:2px;height:30px;background:#00E5FF;}
.arrow-head {font-size:20px;color:#00E5FF;animation:bounce 1.5s ease-in-out infinite;}
@keyframes bounce {0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}
.program {width:280px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:20px;position:relative;}
.program-label {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;}
.program-box {height:80px;background:#0a1628;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;color:#22c55e;font-weight:600;}
.program-box .ok {color:#22c55e;}
</style></head><body>
<div class="input-box">
  <div class="input-label">正常输入 (JSON格式)</div>
  <div class="input-data">
{<br/>
&nbsp;&nbsp;<span class="field">"name"</span>: <span class="val">"Alice"</span>,<br/>
&nbsp;&nbsp;<span class="field">"age"</span>: <span class="val">25</span>,<br/>
&nbsp;&nbsp;<span class="field">"email"</span>: <span class="val">"alice@test.com"</span><br/>
}
  </div>
</div>
<div class="arrow"><div class="arrow-line"></div><div class="arrow-head">→</div></div>
<div class="program">
  <div class="program-label">目标程序解析</div>
  <div class="program-box"><span class="ok">✓ 解析成功，正常处理</span></div>
</div>
</body></html>`
    },
    {
      title: "AFL++ 模糊变异",
      description: "AFL++ 对种子输入进行多种变异：位翻转、字节替换、块插入、字典替换。每次变异产生新的测试用例，如果程序执行了新路径，就保留该用例。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;}
.title {font-size:18px;font-weight:bold;color:#00E5FF;text-align:center;}
.subtitle {font-size:13px;color:#94a3b8;text-align:center;max-width:500px;}
.seed-row {display:flex;align-items:center;gap:20px;}
.seed-box {border:1px solid;border-radius:12px;padding:14px 16px;background:#111a2a;min-width:120px;text-align:center;}
.seed-box.original {border-color:#FFB300;}
.seed-box.mutated {border-color:#FF5252;}
.seed-box.new-path {border-color:#22c55e;}
.seed-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;}
.seed-box.original .seed-label {color:#FFB300;}
.seed-box.mutated .seed-label {color:#FF5252;}
.seed-box.new-path .seed-label {color:#22c55e;}
.seed-content {font-family:monospace;font-size:12px;color:#E0E8F0;}
.seed-content .byte {display:inline-block;width:18px;text-align:center;}
.seed-content .flip {color:#FF5252;background:#FF525220;border-radius:3px;}
.seed-content .new {color:#22c55e;background:#22c55e20;border-radius:3px;}
.arrow-mutate {font-size:24px;color:#334155;}
.variants {display:flex;gap:12px;}
.coverage-bar {width:500px;height:8px;background:#1E3A5F;border-radius:4px;overflow:hidden;}
.coverage-fill {height:100%;background:linear-gradient(90deg,#00E5FF,#22c55e);border-radius:4px;animation:expand 2s ease-out forwards;}
@keyframes expand {0%{width:15%;}100%{width:62%;}}
.coverage-label {font-size:11px;color:#94a3b8;text-align:center;margin-top:6px;}
</style></head><body>
<div class="title">AFL++ 输入变异策略</div>
<div class="subtitle">位翻转、字节替换、块插入、字典替换 → 发现新路径</div>
<div class="seed-row">
  <div class="seed-box original">
    <div class="seed-label">原始种子</div>
    <div class="seed-content"><span class="byte">41</span><span class="byte">42</span><span class="byte">43</span><span class="byte">00</span></div>
  </div>
  <div class="arrow-mutate">→</div>
  <div class="variants">
    <div class="seed-box mutated">
      <div class="seed-label">位翻转</div>
      <div class="seed-content"><span class="byte">41</span><span class="byte flip">C2</span><span class="byte">43</span><span class="byte">00</span></div>
    </div>
    <div class="seed-box mutated">
      <div class="seed-label">字节替换</div>
      <div class="seed-content"><span class="byte">41</span><span class="byte">FF</span><span class="byte">43</span><span class="byte">00</span></div>
    </div>
    <div class="seed-box new-path">
      <div class="seed-label">块插入</div>
      <div class="seed-content"><span class="byte">41</span><span class="byte new">7F</span><span class="byte new">7F</span><span class="byte">43</span></div>
    </div>
  </div>
</div>
<div class="coverage-bar"><div class="coverage-fill"></div></div>
<div class="coverage-label">代码覆盖率: 15% → 62% (发现新执行路径)</div>
</body></html>`
    },
    {
      title: "崩溃捕获与分析",
      description: "当变异输入导致程序崩溃（如段错误、断言失败），AFL++ 保存该输入为崩溃样本。分析崩溃样本可以定位漏洞位置和根因。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;gap:40px;}
.flow {display:flex;flex-direction:column;gap:12px;align-items:center;}
.flow-item {display:flex;align-items:center;gap:12px;}
.flow-box {border:1px solid;border-radius:12px;padding:12px 16px;min-width:160px;text-align:center;}
.flow-box.crash {border-color:#FF5252;background:#FF525210;}
.flow-box.analyze {border-color:#FFB300;background:#FFB30010;}
.flow-box.fix {border-color:#22c55e;background:#22c55e10;}
.flow-label {font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;}
.flow-box.crash .flow-label {color:#FF5252;}
.flow-box.analyze .flow-label {color:#FFB300;}
.flow-box.fix .flow-label {color:#22c55e;}
.flow-text {font-size:13px;color:#E0E8F0;}
.flow-arrow {font-size:20px;color:#334155;}
.terminal {width:400px;background:#0a0a0a;border:1px solid #334155;border-radius:12px;overflow:hidden;}
.terminal-header {height:32px;background:#1a1a1a;border-bottom:1px solid #333;display:flex;align-items:center;padding:0 12px;gap:6px;}
.terminal-body {padding:14px;font-family:monospace;font-size:11px;line-height:1.8;}
.terminal-body .prompt {color:#00E5FF;}
.terminal-body .cmd {color:#E0E8F0;}
.terminal-body .output {color:#94a3b8;}
.terminal-body .crash {color:#FF5252;font-weight:bold;}
.terminal-body .addr {color:#FFB300;}
</style></head><body>
<div class="flow">
  <div class="flow-item">
    <div class="flow-box crash"><div class="flow-label">发现崩溃</div><div class="flow-text">SIGSEGV 段错误</div></div>
  </div>
  <div class="flow-arrow">↓</div>
  <div class="flow-item">
    <div class="flow-box analyze"><div class="flow-label">分析样本</div><div class="flow-text">最小化 + 根因定位</div></div>
  </div>
  <div class="flow-arrow">↓</div>
  <div class="flow-item">
    <div class="flow-box fix"><div class="flow-label">修复验证</div><div class="flow-text">补丁 + 回归测试</div></div>
  </div>
</div>
<div class="terminal">
  <div class="terminal-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div></div>
  <div class="terminal-body">
    <div><span class="prompt">$</span> <span class="cmd">./afl-showmap -o map.out ./target ./crashes/id:000001</span></div>
    <div class="crash">[!] Crash at parse_json() → memcpy()</div>
    <div class="crash">[!] Address: <span class="addr">0x7fff8a2b3c00</span> (stack buffer overflow)</div>
    <div class="output"></div>
    <div><span class="prompt">$</span> <span class="cmd">gdb -q ./target ./crashes/id:000001</span></div>
    <div class="crash">Program received signal SIGSEGV, Segmentation fault.</div>
    <div class="output">0x0000000000401234 in parse_json () at src/parser.c:142</div>
    <div class="output">142&nbsp;&nbsp;&nbsp;&nbsp;memcpy(buf, input, len);  // len > buf_size</div>
  </div>
</div>
</body></html>`
    }
  ]
});

export const binaryVulnAnimation = JSON.stringify({
  title: "二进制漏洞分析 — 从反汇编到利用",
  steps: [
    {
      title: "静态分析 — IDA Pro 反汇编",
      description: "将二进制文件加载到 IDA Pro，查看反汇编代码和函数调用图。重点关注接收用户输入的函数（如 read, gets, scanf）和内存操作函数（如 strcpy, memcpy）。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:monospace,sans-serif;display:flex;align-items:center;justify-content:center;gap:20px;}
.ida {width:560px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;overflow:hidden;}
.ida-header {height:32px;background:#0f172a;border-bottom:1px solid #1E3A5F;display:flex;align-items:center;padding:0 12px;gap:8px;}
.ida-title {font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;}
.ida-body {padding:16px;font-size:11px;line-height:1.8;}
.asm-line {display:flex;gap:8px;padding:1px 0;}
.asm-line:hover {background:#1E3A5F30;}
.asm-addr {color:#7A8BA5;min-width:80px;}
.asm-bytes {color:#334155;min-width:140px;}
.asm-inst {color:#E0E8F0;}
.asm-inst .mnem {color:#FFB300;}
.asm-inst .reg {color:#00E5FF;}
.asm-inst .num {color:#FF5252;}
.asm-inst .func {color:#22c55e;}
.asm-comment {color:#94a3b8;margin-left:8px;}
.asm-line.danger {background:#FF525215;border-left:2px solid #FF5252;}
.sidebar {width:200px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:12px;}
.sidebar-title {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
.sidebar-item {font-size:11px;color:#E0E8F0;padding:4px 0;border-bottom:1px solid #1E3A5F;}
.sidebar-item .func-name {color:#22c55e;}
.sidebar-item .xref {color:#FFB300;}
</style></head><body>
<div class="sidebar">
  <div class="sidebar-title">Functions</div>
  <div class="sidebar-item"><span class="func-name">_start</span> <span class="xref">xref: 1</span></div>
  <div class="sidebar-item"><span class="func-name">main</span> <span class="xref">xref: 1</span></div>
  <div class="sidebar-item" style="background:#FF525220;border-radius:4px;padding:4px 8px;"><span class="func-name" style="color:#FF5252;">vuln</span> <span class="xref">xref: 2</span></div>
  <div class="sidebar-item"><span class="func-name">greet</span> <span class="xref">xref: 1</span></div>
  <div class="sidebar-item"><span class="func-name">exit</span> <span class="xref">xref: 4</span></div>
</div>
<div class="ida">
  <div class="ida-header"><span class="ida-title">IDA Pro — vuln() 反汇编</span></div>
  <div class="ida-body">
    <div class="asm-line"><span class="asm-addr">.text:401120</span><span class="asm-bytes">55 48 89 e5</span><span class="asm-inst"><span class="mnem">push</span> <span class="reg">rbp</span></span><span class="asm-comment">; 函数序言</span></div>
    <div class="asm-line"><span class="asm-addr">.text:401121</span><span class="asm-bytes">48 89 e5</span><span class="asm-inst"><span class="mnem">mov</span> <span class="reg">rbp</span>, <span class="reg">rsp</span></span></div>
    <div class="asm-line"><span class="asm-addr">.text:401124</span><span class="asm-bytes">48 83 ec 40</span><span class="asm-inst"><span class="mnem">sub</span> <span class="reg">rsp</span>, <span class="num">0x40</span></span><span class="asm-comment">; 64字节栈空间</span></div>
    <div class="asm-line" style="height:4px;"></div>
    <div class="asm-line danger"><span class="asm-addr">.text:401128</span><span class="asm-bytes">48 8d 45 c0</span><span class="asm-inst"><span class="mnem">lea</span> <span class="reg">rax</span>, [<span class="reg">rbp</span>-<span class="num">0x40</span>]</span><span class="asm-comment">; buf 地址 = rbp-0x40</span></div>
    <div class="asm-line danger"><span class="asm-addr">.text:40112c</span><span class="asm-bytes">48 89 c7</span><span class="asm-inst"><span class="mnem">mov</span> <span class="reg">rdi</span>, <span class="reg">rax</span></span><span class="asm-comment">; 第一个参数 = buf</span></div>
    <div class="asm-line danger"><span class="asm-addr">.text:40112f</span><span class="asm-bytes">e8 cc fe ff ff</span><span class="asm-inst"><span class="mnem">call</span> <span class="func">gets</span></span><span class="asm-comment">; ⚠ gets() 不检查长度！</span></div>
    <div class="asm-line" style="height:4px;"></div>
    <div class="asm-line"><span class="asm-addr">.text:401134</span><span class="asm-bytes">b8 00 00 00 00</span><span class="asm-inst"><span class="mnem">mov</span> <span class="reg">eax</span>, <span class="num">0</span></span><span class="asm-comment">; 返回 0</span></div>
    <div class="asm-line"><span class="asm-addr">.text:401139</span><span class="asm-bytes">c9</span><span class="asm-inst"><span class="mnem">leave</span></span></div>
    <div class="asm-line"><span class="asm-addr">.text:40113a</span><span class="asm-bytes">c3</span><span class="asm-inst"><span class="mnem">ret</span></span><span class="asm-comment">; 返回调用者</span></div>
  </div>
</div>
</body></html>`
    },
    {
      title: "动态调试 — GDB 断点分析",
      description: "在 GDB 中设置断点，观察程序执行时的寄存器和栈内存。当输入超过64字节时，可以看到返回地址被覆盖，导致程序控制流被劫持。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:monospace,sans-serif;display:flex;align-items:center;justify-content:center;gap:20px;}
.terminal {width:400px;background:#0a0a0a;border:1px solid #334155;border-radius:12px;overflow:hidden;}
.terminal-header {height:32px;background:#1a1a1a;border-bottom:1px solid #333;display:flex;align-items:center;padding:0 12px;gap:6px;}
.terminal-body {padding:14px;font-size:11px;line-height:1.8;}
.terminal-body .prompt {color:#00E5FF;}
.terminal-body .cmd {color:#E0E8F0;}
.terminal-body .output {color:#94a3b8;}
.terminal-body .reg-name {color:#FFB300;}
.terminal-body .reg-val {color:#22c55e;}
.terminal-body .addr {color:#FF5252;}
.stack {width:320px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:14px;}
.stack-title {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;}
.stack-row {display:flex;align-items:center;gap:8px;padding:4px 0;font-size:11px;border-bottom:1px solid #1E3A5F;}
.stack-row:last-child {border-bottom:none;}
.stack-addr {color:#7A8BA5;min-width:100px;}
.stack-val {color:#E0E8F0;font-family:monospace;flex:1;}
.stack-val.safe {color:#22c55e;}
.stack-val.danger {color:#FF5252;background:#FF525220;padding:2px 6px;border-radius:3px;animation:flash 1s ease-in-out infinite;}
@keyframes flash {0%,100%{opacity:1;}50%{opacity:0.5;}}
</style></head><body>
<div class="terminal">
  <div class="terminal-header"><div style="width:10px;height:10px;border-radius:50%;background:#FF5252;"></div><div style="width:10px;height:10px;border-radius:50%;background:#FFB300;"></div><div style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></div></div>
  <div class="terminal-body">
    <div><span class="prompt">(gdb)</span> <span class="cmd">b *vuln+15</span></div>
    <div class="output">Breakpoint 1 at 0x40112f</div>
    <div><span class="prompt">(gdb)</span> <span class="cmd">r</span></div>
    <div class="output">Starting program: ./target</div>
    <div class="output">AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA</div>
    <div class="output"></div>
    <div><span class="prompt">(gdb)</span> <span class="cmd">x/20gx $rsp-0x50</span></div>
    <div class="output">0x7fffffffe008: 0x4141414141414141  0x4141414141414141</div>
    <div class="output">0x7fffffffe018: 0x4141414141414141  0x4141414141414141</div>
    <div class="output">0x7fffffffe028: 0x4141414141414141  0x4141414141414141</div>
    <div class="output">0x7fffffffe038: 0x4141414141414141  0x4141414141414141</div>
    <div class="output">0x7fffffffe048: 0x4141414141414141  <span class="addr">0x0000000000401234</span></div>
    <div class="output"></div>
    <div><span class="prompt">(gdb)</span> <span class="cmd">i r</span></div>
    <div class="output"><span class="reg-name">rip</span>  <span class="reg-val">0x40113a</span>  &lt;vuln+26&gt;   ret</div>
  </div>
</div>
<div class="stack">
  <div class="stack-title">栈内存布局 (输入72字节 'A')</div>
  <div class="stack-row"><span class="stack-addr">rbp-0x40</span><span class="stack-val safe">buf[64] 填充</span></div>
  <div class="stack-row"><span class="stack-addr">rbp-0x08</span><span class="stack-val safe">saved rbp</span></div>
  <div class="stack-row"><span class="stack-addr">rbp+0x00</span><span class="stack-val danger">0x0000000000401234 ← 返回地址被覆盖!</span></div>
  <div class="stack-row"><span class="stack-addr">rbp+0x08</span><span class="stack-val">调用者栈帧</span></div>
</div>
</body></html>`
    },
    {
      title: "漏洞利用 — 覆盖返回地址",
      description: "通过精心构造 payload，覆盖返回地址为恶意函数地址（或 Shellcode 地址）。当函数返回时，程序跳转到攻击者控制的代码执行。",
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
* {margin:0;padding:0;box-sizing:border-box;}
body {width:100%;height:100vh;overflow:hidden;background:#0a1628;font-family:monospace,sans-serif;display:flex;align-items:center;justify-content:center;gap:24px;}
.payload {width:320px;border:1px solid #1E3A5F;border-radius:12px;background:#111a2a;padding:16px;}
.payload-title {font-size:11px;color:#7A8BA5;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;}
.payload-bytes {font-family:monospace;font-size:11px;line-height:1.8;}
.payload-bytes .padding {color:#94a3b8;}
.payload-bytes .addr {color:#FF5252;background:#FF525220;padding:1px 4px;border-radius:3px;}
.payload-bytes .shellcode {color:#22c55e;background:#22c55e20;padding:1px 4px;border-radius:3px;}
.arrow-big {font-size:32px;color:#FF5252;animation:slide 1.5s ease-in-out infinite;}
@keyframes slide {0%,100%{transform:translateX(0);}50%{transform:translateX(8px);}}
.result {width:340px;border:1px solid #FF525250;border-radius:12px;background:#FF525210;padding:16px;}
.result-title {font-size:13px;color:#FF5252;font-weight:bold;margin-bottom:10px;}
.result-code {font-family:monospace;font-size:11px;color:#E0E8F0;line-height:1.8;background:#0a0a0a;border-radius:6px;padding:10px;}
.result-code .shell {color:#22c55e;}
</style></head><body>
<div class="payload">
  <div class="payload-title">Payload 构造 (72字节)</div>
  <div class="payload-bytes">
<span class="padding">'A' * 64</span>          <span style="color:#94a3b8;">← 填充 buf[64]</span><br/>
<span class="padding">+ 'BBBBBBBB'</span>       <span style="color:#94a3b8;">← 覆盖 saved rbp</span><br/>
<span class="addr">+ 0x0000000000401234</span> <span style="color:#94a3b8;">← 覆盖返回地址</span><br/>
<span class="shellcode">+ shellcode</span>         <span style="color:#94a3b8;">← 恶意代码</span>
  </div>
</div>
<div class="arrow-big">→</div>
<div class="result">
  <div class="result-title">⚠ 执行流被劫持</div>
  <div class="result-code">
    <span class="shell">$</span> python3 exploit.py<br/>
    <span class="shell">$</span> id<br/>
    uid=1000(www-data) gid=1000(www-data) groups=1000(www-data)<br/>
    <span class="shell">$</span> cat /etc/shadow<br/>
    root:$6$...:0:0:root:/root:/bin/bash<br/>
    ...<br/>
    <span class="shell">$</span> <span style="color:#FF5252;"># 攻击者获得服务器控制权</span>
  </div>
</div>
</body></html>`
    }
  ]
});
