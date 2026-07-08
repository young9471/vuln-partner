# 漏洞伙伴系统 (Vuln Partner)

网络安全教学实训平台，面向高校网络安全专业教学场景，提供知识图谱、漏洞挖掘实训、AI 辅助分析等功能。

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 前端 | React 19 + TypeScript + Vite 7 + Tailwind CSS + shadcn/ui |
| 后端 | Hono + tRPC + Drizzle ORM |
| 数据库 | MySQL 8.0 |
| AI 集成 | Kimi / DeepSeek API |

---

## 前置要求

- Node.js ≥ 20
- Docker & Docker Compose
- Git

---

## 快速部署（5 分钟）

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

编辑 `.env` 文件，填入以下内容（使用 Docker Compose 中的 MySQL 配置）：

```env
# ── Backend ─────────────────────────────────────────────────────
APP_ID=vuln_partner
APP_SECRET=your-secret-key-change-this

# ── Database ───────────────────────────────────────────────────
DATABASE_URL=mysql://vuln_user:vuln_pass@localhost:3306/vuln_partner

# ── Frontend (exposed to browser via Vite) ──────────────────────
VITE_KIMI_AUTH_URL=https://auth.kimi.com
VITE_APP_ID=your-kimi-app-id

# ── Backend (Auth) ─────────────────────────────────────────────
KIMI_AUTH_URL=https://auth.kimi.com
KIMI_OPEN_URL=https://open.kimi.com

# ── Admin Role ──────────────────────────────────────────────────
OWNER_UNION_ID=your-union-id
```

### 4. 启动 MySQL

```bash
docker-compose up -d
```

等待 MySQL 就绪（约 10 秒）。

### 5. 数据库迁移

```bash
npm run db:generate
npm run db:migrate
```

### 6. 导入种子数据

```bash
npm run db:seed
```

> 此命令会导入：
> - 20 个知识分类
> - 105 个知识原子（含 6 个交互式分步动画）
> - 8 个演示用户（1 管理员 + 1 教师 + 6 学生）
> - 16 个漏洞发现记录
> - 12 条提示词日志
> - 4 个数字人聊天会话
> - 6 份学习评估
> - 6 条六维评价记录
> - 6 条诚信检查记录
> - 3 份课堂资料

### 7. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3001

### 8. 生产构建（可选）

```bash
npm run build
npm start
```

---

## 演示账号

| 角色 | 用户名 | Union ID | 说明 |
|---|---|---|---|
| 管理员 | 张管理 | `demo-admin` | 系统管理 |
| 教师 | 李教授 | `demo-teacher` | 教学管理 |
| 学生 | 王小明 | `demo-s1` | 优秀学生 |
| 学生 | 赵思远 | `demo-s2` | 优秀学生 |
| 学生 | 陈雨桐 | `demo-s3` | 普通学生 |
| 学生 | 刘子轩 | `demo-s4` | 普通学生 |
| 学生 | 孙悦琪 | `demo-s5` | 普通学生 |
| 学生 | 周天宇 | `demo-s6` | 优秀学生 |

---

## 项目结构

```
vuln-partner/
├── api/                    # 后端 API 路由（tRPC + Hono）
│   ├── routers/           # tRPC 路由定义
│   └── boot.ts            # 后端启动入口
├── db/                     # 数据库相关
│   ├── schema.ts          # Drizzle ORM 表定义
│   ├── seed.ts            # 种子数据入口
│   ├── animations.ts      # 知识原子动画数据
│   └── migrations/        # 数据库迁移文件
├── scripts/               # 独立脚本
│   └── seed-knowledge.ts  # 完整知识树数据（105 原子）
├── src/                    # 前端源码
│   ├── components/        # React 组件
│   ├── pages/             # 页面组件
│   ├── hooks/             # 自定义 Hooks
│   └── lib/               # 工具函数
├── docker-compose.yml     # Docker 一键启动 MySQL
├── .env.example           # 环境变量模板
└── package.json           # 依赖与脚本
```

---

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动开发服务器（前端 + 后端） |
| `npm run build` | 生产构建 |
| `npm start` | 启动生产服务 |
| `npm run db:generate` | 生成数据库迁移 |
| `npm run db:migrate` | 执行数据库迁移 |
| `npm run db:seed` | 导入种子数据 |
| `docker-compose up -d` | 启动 MySQL |
| `docker-compose down` | 停止 MySQL |

---

## 注意事项

1. **`.env` 文件** — 包含敏感信息，已加入 `.gitignore`，不会被提交到 GitHub。新机器部署时必须手动创建。
2. **Docker MySQL** — 数据通过 Docker Volume 持久化，重启容器不会丢失。
3. **种子数据** — `npm run db:seed` 是幂等的（主键冲突会导致失败）。如需重新导入，先清空数据库表。
4. **动画数据** — 6 个知识原子的分步动画数据存储在 `db/animations.ts`，随 `db:seed` 一同导入。

---

## License

MIT
