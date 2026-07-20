# DEPLOY_AGENT.md — 漏洞伙伴系统部署手册（AI Agent 专用）

> 本文档写给 AI 编程助手（Claude Code / Kimi / Cursor / Copilot Agent 等）。
> 目标：在一台干净的机器上，无人值守地完成部署并通过验证清单。
> 遇到与文档不符的输出时，停下来排查，不要跳过验证步骤。

## 0. 环境前提

- 操作系统：Windows / macOS / Linux 均可
- 必需软件：Node.js ≥ 20（含 npm）、Git、Docker + Docker Compose
- 如果没有 Docker 但已有 MySQL 8：跳过第 3 步，改用「方式 B」

先自检，缺什么先装什么：

```bash
node -v        # 期望 v20 以上
npm -v
git --version
docker --version && docker compose version
```

## 1. 获取代码

```bash
git clone https://github.com/young9471/vuln-partner.git
cd vuln-partner
```

（如果代码已在当前目录，跳过克隆，直接进入项目根目录。）

## 2. 安装依赖

```bash
npm install
```

预期：无 ERRO 级别输出收尾。node-sass/gyp 类报错与本项目无关，出现说明装错了目录。

## 3. 配置环境变量

复制模板：

- Linux/macOS：`cp .env.example .env`
- Windows (cmd/powershell)：`copy .env.example .env`

将 `.env` 写为如下内容（演示模式，无需任何外部账号）：

```env
APP_ID=vuln_partner
APP_SECRET=agent-generated-random-string
DATABASE_URL=mysql://vuln_user:vuln_pass@localhost:3306/vuln_partner
VITE_KIMI_AUTH_URL=
VITE_APP_ID=
KIMI_AUTH_URL=
KIMI_OPEN_URL=
OWNER_UNION_ID=demo-admin
```

注意：不要提交 `.env`；不要改动 docker-compose.yml 中的 MySQL 账号，否则 DATABASE_URL 要同步改。

## 4. 启动 MySQL

方式 A（默认）：

```bash
docker compose up -d
docker compose ps   # 等待 mysql 容器状态为 healthy / running，约 10 秒
```

方式 B（已有 MySQL 8）：

```sql
CREATE DATABASE vuln_partner CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

并把 `.env` 的 `DATABASE_URL` 改成对应连接串，然后继续。

连通性自检（方式 A）：

```bash
docker exec vuln_partner_mysql mysqladmin ping -h localhost --silent && echo MYSQL_OK
```

## 5. 初始化表结构

```bash
npm run db:push
```

预期输出包含 `Changes applied`。若提示交互确认，说明库里已有表——确认是空库后重试，或先 `DROP DATABASE` 重建。

## 6. 导入种子数据

```bash
npm run db:seed
```

预期收尾输出：`✅ Done! Demo data seeded successfully.` 及 8 个演示账号清单。

若报主键冲突（Duplicate entry）：说明重复执行了 seed。重置方法——

```bash
docker exec vuln_partner_mysql mysql -uvuln_user -pvuln_pass \
  -e "DROP DATABASE vuln_partner; CREATE DATABASE vuln_partner CHARACTER SET utf8mb4;"
npm run db:push && npm run db:seed
```

## 7. 启动服务

开发模式：

```bash
npm run dev
```

预期：输出 `Local: http://localhost:3001/`。保持进程运行，进行第 8 步验证。

生产模式（验证可构建即可，验证完可停止）：

```bash
npm run build && npm start
```

## 8. 验证清单（全部通过才算部署成功）

### 8.1 数据量验证

```bash
docker exec vuln_partner_mysql mysql -uvuln_user -pvuln_pass vuln_partner -e "
SELECT
  (SELECT COUNT(*) FROM knowledge_atoms) AS atoms,
  (SELECT COUNT(*) FROM knowledge_atoms WHERE animation_html LIKE '%\"steps\"%') AS anims,
  (SELECT COUNT(*) FROM knowledge_atoms WHERE JSON_LENGTH(prerequisites) > 0) AS prereqs,
  (SELECT COUNT(*) FROM users) AS users;"
```

期望值：`atoms=105, anims=15, prereqs=22, users=8`。任何一项不符：重跑 `npm run db:seed`（空库状态下）。

### 8.2 页面验证

1. 浏览器打开 http://localhost:3001
2. 登录页选择演示账号（如 赵思远 / demo-s2）进入
3. 左侧「知识原子」→ 顶部「动画演示」标签 → 应看到 15 张动画卡片
4. 点开「栈溢出原理」卡片的「分步动画演示」：
   - 左侧应有 5 个步骤的导航列表，可点击单步跳转
   - 底部有「上一步 / 播放 / 下一步」，点「播放」自动连播
   - 场景为暗色内存栈帧图，无空白、无元素重叠

### 8.3 静态检查（可选）

```bash
npm run check   # TypeScript 零错误
npm run lint    # ESLint 零错误
```

## 9. 常见问题

| 现象 | 处理 |
|---|---|
| `db:push` 报 DATABASE_URL required | `.env` 缺失或未加载，确认文件在项目根目录 |
| 连不上 MySQL | `docker compose ps` 看容器；端口 3306 被本机 MySQL 占用时，先停本机服务或改 compose 端口映射并同步改 DATABASE_URL |
| 页面白屏 | 看终端/浏览器控制台；确认 `npm run dev` 在运行且端口未被占用 |
| 动画卡片数为 0 | 执行 `npx tsx scripts/seed-step-animations.ts`（幂等）后刷新 |
| 演示登录无反应 | 确认 `api/boot.ts` 中 `/api/demo-login` 存在且后端已随 dev 启动 |

## 10. 收尾

- 验证完成后，如需常驻运行：停止 dev，改用 `npm run build && npm start`，或交给进程管理器（pm2 / systemd / Docker）。
- 向使用者分发演示账号表（见 README「演示账号」一节）。
- 生产环境务必修改 `APP_SECRET`，并考虑移除 `/api/demo-login`。
