# 漏洞伙伴系统 (Vuln Partner)

面向高校网络安全教学场景的智能实训平台：知识图谱 + 知识原子（含分步动画演示）+ 漏洞挖掘实训 + 数字人 AI 伴学 + 学情分析与诚信检查。

其他学院拿到本仓库后，可以**手动部署**（按下面步骤约 10 分钟），也可以把 [`DEPLOY_AGENT.md`](./DEPLOY_AGENT.md) 交给 AI 编程助手自动完成部署。

---

## 功能一览

- **知识原子**：5 大知识域、31 个分类、105 个知识原子，含前置依赖链
- **分步动画演示**：15 个抽象原子（栈溢出、堆管理、UAF、格式化字符串、整数溢出、ROP、Shellcode、Stack Canary、NX/DEP、ASLR、PE 结构、反汇编、断点调试、壳、DLL 注入）配有可单步分解 / 自动播放的原理动画
- **漏洞实训**：漏洞发现记录、提示词日志、学习评估
- **数字人伴学**：AI 对话辅导（接入 Kimi / DeepSeek 等模型）
- **学情分析**：六维评价、诚信检查、课堂资料管理

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 前端 | React 19 + TypeScript + Vite 7 + Tailwind CSS + shadcn/ui |
| 后端 | Hono + tRPC + Drizzle ORM（与前端同进程运行） |
| 数据库 | MySQL 8.0 |
| AI 集成 | Kimi / DeepSeek API（可选，不配置不影响演示功能） |

---

## 前置要求

| 软件 | 版本 | 说明 |
|---|---|---|
| Node.js | ≥ 20 | 含 npm |
| Docker + Docker Compose | 任意稳定版 | 用于一键启动 MySQL；已有 MySQL 8 可不用 |
| Git | 任意 | 克隆代码 |

---

## 手动部署（从零到可用）

### 1. 克隆代码

```bash
git clone https://github.com/young9471/vuln-partner.git
cd vuln-partner
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

用编辑器打开 `.env`，**最小可用配置**如下（演示模式，无需 Kimi 账号）：

```env
APP_ID=vuln_partner
APP_SECRET=please-change-me-to-a-random-string

# 数据库连接：与 docker-compose.yml 中的账号一致
DATABASE_URL=mysql://vuln_user:vuln_pass@localhost:3306/vuln_partner

# Kimi OAuth（演示模式可留空，登录页走"演示账号"入口）
VITE_KIMI_AUTH_URL=
VITE_APP_ID=
KIMI_AUTH_URL=
KIMI_OPEN_URL=

# 管理员 Union ID：首次以该 ID 登录的账号自动成为 admin
OWNER_UNION_ID=demo-admin
```

> 如果接入正式 Kimi OAuth，把 4 个 Kimi 相关变量填成实际值即可；不填则使用内置演示登录。

### 4. 启动 MySQL

方式 A —— Docker Compose（推荐）：

```bash
docker compose up -d
```

等待约 10 秒让 MySQL 完成初始化。

方式 B —— 使用已有 MySQL 8：自行创建数据库，并把 `.env` 的 `DATABASE_URL` 指向它：

```sql
CREATE DATABASE vuln_partner CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. 初始化表结构

```bash
npm run db:push
```

该命令按 `db/schema.ts` 直接在数据库中创建全部表（Drizzle push，空库上非交互执行）。

### 6. 导入种子数据

```bash
npm run db:seed
```

一次导入全部演示数据：

- 31 个知识分类、105 个知识原子
- 22 组原子前置依赖关系
- **15 个分步原理动画**（存于 `db/step-animations/`，随 seed 写入）
- 8 个演示账号（1 管理员 + 1 教师 + 6 学生）
- 漏洞发现记录、提示词日志、数字人会话、学习评估、六维评价、诚信检查、课堂资料

> `db:seed` 使用固定主键，**不是幂等的**；重复执行会主键冲突。需要重置时先清空库再执行。

### 7. 启动

开发模式（前后端同端口，默认 3001）：

```bash
npm run dev
```

访问 http://localhost:3001 ，登录页选择**演示账号**即可进入。

生产模式：

```bash
npm run build
npm start
```

### 8. 验证部署是否成功

进入 MySQL 执行（应得到 `105 / 15 / 22 / 8`）：

```sql
SELECT
  (SELECT COUNT(*) FROM knowledge_atoms)                                     AS atoms,     -- 105
  (SELECT COUNT(*) FROM knowledge_atoms WHERE animation_html LIKE '%"steps"%') AS anims,   -- 15
  (SELECT COUNT(*) FROM knowledge_atoms WHERE JSON_LENGTH(prerequisites) > 0) AS prereqs,  -- 22
  (SELECT COUNT(*) FROM users)                                               AS users;     -- 8
```

页面上：登录 `demo-s2` → 知识原子 → "动画演示"标签 → 任意卡片点"分步动画演示"，应看到步骤导航与自动播放控件。

---

## 使用 AI Agent 部署

把仓库根目录的 [`DEPLOY_AGENT.md`](./DEPLOY_AGENT.md) 全文交给任意 AI 编程助手（Claude Code / Kimi / Cursor / Copilot Agent 等），或直接对它说：

> 请按照当前仓库 `DEPLOY_AGENT.md` 中的步骤部署这个项目：安装依赖、配置 .env、启动 MySQL、初始化表结构、导入种子数据并启动开发服务器，最后按文档中的验证清单自查。

该文档包含每一步的命令、预期输出、验证 SQL 和常见问题处理，Agent 可以无人值守跑完全流程。

---

## 演示账号

| 角色 | 姓名 | Union ID | 说明 |
|---|---|---|---|
| 管理员 | 张管理 | `demo-admin` | 系统管理 |
| 教师 | 李教授 | `demo-teacher` | 教学管理 |
| 学生 | 王小明 | `demo-s1` | 学生 |
| 学生 | 赵思远 | `demo-s2` | 优秀学生 |
| 学生 | 陈雨桐 | `demo-s3` | 学生 |
| 学生 | 刘子轩 | `demo-s4` | 学生 |
| 学生 | 孙悦琪 | `demo-s5` | 学生 |
| 学生 | 周天宇 | `demo-s6` | 优秀学生 |

---

## 升级已有部署（老库 → 新版本）

1. `git pull` 后 `npm install`
2. `npm run db:push` 同步表结构变更
3. 如有数据订正，按编号顺序执行 `db/migrations/*.sql`（每个文件头部有说明；全新部署无需执行）：
   ```bash
   mysql -u vuln_user -p vuln_partner < db/migrations/0004_xxx.sql
   ```
4. 重新执行动画同步（幂等，不影响其他数据）：
   ```bash
   npx tsx scripts/seed-step-animations.ts
   ```

---

## 项目结构

```
vuln-partner/
├── api/                    # 后端（tRPC 路由 + Hono 入口）
│   └── boot.ts             # 服务启动入口（含 /api/demo-login 演示登录）
├── db/
│   ├── schema.ts           # Drizzle 表定义
│   ├── seed.ts             # 种子数据入口（含前置关系 + 分步动画）
│   ├── step-animations/    # 15 个分步动画源文件（theme.ts 为共享视觉规范）
│   └── migrations/         # 老库升级用 SQL（新部署不需要）
├── scripts/
│   ├── seed-knowledge.ts   # 知识树数据源（105 原子）
│   ├── seed-prerequisites.ts  # 独立同步前置关系 + 动画（等价于 db:seed 的对应部分）
│   └── seed-step-animations.ts# 独立同步分步动画（幂等）
├── src/                    # 前端源码
│   ├── components/         # 组件（AnimationViewer 为动画播放器）
│   └── pages/              # 页面
├── docker-compose.yml      # MySQL 8 一键启动
├── .env.example            # 环境变量模板
├── DEPLOY_AGENT.md         # 给 AI Agent 的部署手册
└── package.json
```

---

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 开发服务器（前后端同端口 3001） |
| `npm run build` / `npm start` | 生产构建 / 启动 |
| `npm run check` | TypeScript 类型检查 |
| `npm run lint` | ESLint |
| `npm run db:push` | 按 schema 同步表结构 |
| `npm run db:seed` | 导入全部种子数据（非幂等） |
| `npx tsx scripts/seed-step-animations.ts` | 单独同步 15 个分步动画（幂等） |
| `docker compose up -d` / `down` | 启动 / 停止 MySQL |

---

## 注意事项

1. `.env` 已加入 `.gitignore`，不会被提交；每台部署机都要自行创建。
2. Docker MySQL 数据经 volume 持久化，重启不丢数据；`docker compose down -v` 会**清空数据**。
3. 种子数据使用固定主键，重复执行 `db:seed` 会冲突报错；重置请先清库。
4. 演示登录接口 `/api/demo-login` 仅供教学演示，生产环境请在 `api/boot.ts` 中移除或加访问控制。
5. `db/animations.ts` 与 `db/update-animations.ts` 为历史遗留（6 个无归属的 Web 漏洞动画），当前不挂接任何原子，可忽略。

---

## License

MIT
