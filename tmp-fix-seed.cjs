const fs = require('fs');
let content = fs.readFileSync('db/seed.ts', 'utf-8');

const importBlock = `import "dotenv/config";
import { getDb } from "../api/queries/connection";
import {
  users,
  knowledgeCategories,
  knowledgeAtoms,
  studyPacks,
  vulnDiscoveries,
  promptLogs,
  digitalChats,
  assessmentRecords,
  integrityChecks,
  learningAssessments,
  studyRecords,
  assignmentRecords,
  classroomMaterials,
} from "./schema";
import {
  sqlInjectionAnimation,
  xssAnimation,
  csrfAnimation,
  fileUploadAnimation,
  fuzzingAnimation,
  binaryVulnAnimation,
} from "./animations";
`;

const oldImports = content.split('async function seed()')[0].trim();
content = content.replace(oldImports + '\n', importBlock);

const startMarker = '  console.log("  → Creating knowledge atoms...");';
const endMarker = '  // ─────────────────────────────────────────────\n  // 4. Study packs';

const startIdx = content.indexOf(startMarker);
const endIdx = content.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
  console.error('Could not find markers');
  process.exit(1);
}

const oldBlock = content.substring(startIdx, endIdx);

const newBlock = `  console.log("  → Creating knowledge atoms...");
  await db.insert(knowledgeAtoms).values([
    { id: 1,  categoryId: 1, title: "SQL注入原理",            content: "SQL注入是通过在应用程序的输入中插入恶意SQL代码，使后端数据库执行非授权操作。常见类型包括联合查询注入、盲注、报错注入等。防御核心：参数化查询、ORM白名单。", promptTemplate: "请分析以下代码是否存在SQL注入漏洞，并给出修复建议：\n\`\`\`{code}\`\`\`", difficulty: "easy",   tags: ["SQL注入","数据库","OWASP"],         estimatedTime: 15, order: 1, isPublished: true, animationHtml: sqlInjectionAnimation },
    { id: 2,  categoryId: 1, title: "XSS跨站脚本攻击",        content: "XSS攻击通过在网页中注入恶意脚本，当其他用户浏览该页面时脚本被执行。分为存储型、反射型、DOM型三种。防御：输入过滤 + 输出编码 + CSP。", promptTemplate: "请判断以下场景属于哪种XSS类型，并给出防御代码：\n{scenario}", difficulty: "medium", tags: ["XSS","浏览器","脚本注入"],       estimatedTime: 20, order: 2, isPublished: true, animationHtml: xssAnimation },
    { id: 3,  categoryId: 1, title: "CSRF跨站请求伪造",        content: "CSRF利用用户已登录的身份，在用户不知情的情况下发起恶意请求。防御方案：SameSite Cookie、CSRF Token、Referer检查。", promptTemplate: "请分析以下请求是否可能被CSRF攻击利用，并说明防御方案：\n{request}", difficulty: "medium", tags: ["CSRF","Cookie","安全头"],           estimatedTime: 20, order: 3, isPublished: true, animationHtml: csrfAnimation },
    { id: 4,  categoryId: 1, title: "文件上传漏洞",            content: "文件上传漏洞是指应用未对用户上传文件进行严格校验，导致攻击者可上传WebShell或恶意文件。校验维度：扩展名、MIME类型、文件头、内容检测。", promptTemplate: "请检查以下文件上传代码的安全问题，并给出加固方案：\n\`\`\`{code}\`\`\`", difficulty: "medium", tags: ["文件上传","WebShell","MIME"],       estimatedTime: 25, order: 4, isPublished: true, animationHtml: fileUploadAnimation },
    { id: 5,  categoryId: 2, title: "Fuzzing基础",              content: "模糊测试（Fuzzing）通过向目标程序输入大量随机/变异数据来发现崩溃和异常。分为黑盒Fuzz、灰盒Fuzz（AFL++）、白盒Fuzz。关键指标：覆盖率、崩溃率。", promptTemplate: "请针对以下接口设计Fuzzing测试用例，包含边界值和异常输入：\n{api_spec}", difficulty: "hard",   tags: ["Fuzzing","AFL","模糊测试"],       estimatedTime: 35, order: 1, isPublished: true, animationHtml: fuzzingAnimation },
    { id: 6,  categoryId: 2, title: "代码审计入门",            content: "代码审计是通读源代码寻找安全漏洞的过程。重点关注：用户输入处理、鉴权逻辑、加密实现、文件操作。工具辅助：Semgrep、CodeQL。", promptTemplate: "请对以下Python/PHP代码进行安全审计，找出潜在漏洞：\n\`\`\`{code}\`\`\`", difficulty: "hard",  tags: ["代码审计","Semgrep","CodeQL"],     estimatedTime: 30, order: 2, isPublished: true },
    { id: 7,  categoryId: 2, title: "二进制漏洞分析",          content: "二进制分析包括静态分析（IDA Pro、Ghidra）和动态分析（GDB、Frida）。重点关注：缓冲区溢出、格式化字符串、Use-After-Free等内存安全问题。", promptTemplate: "请分析以下汇编代码片段，识别可能的漏洞类型：\n\`\`\`{asm}\`\`\`", difficulty: "hard",  tags: ["二进制","IDA","Ghidra","溢出"],     estimatedTime: 40, order: 3, isPublished: true, animationHtml: binaryVulnAnimation },
    { id: 8,  categoryId: 3, title: "PoC编写规范",              content: "PoC（Proof of Concept）是验证漏洞存在的最小可复现代码。编写原则：最小化、可复现、无破坏性。包含：漏洞描述、影响版本、复现步骤、利用代码。", promptTemplate: "请为以下漏洞编写一个最小可复现的PoC：\n漏洞类型：{type}\n影响组件：{component}", difficulty: "medium", tags: ["PoC","复现","漏洞验证"],             estimatedTime: 20, order: 1, isPublished: true },
    { id: 9,  categoryId: 3, title: "漏洞报告撰写",            content: "高质量漏洞报告包含：标题、CVSS评分、漏洞描述、影响范围、复现步骤、修复建议、时间线。好的报告能加速漏洞被修复。", promptTemplate: "请根据以下信息生成一份标准的漏洞报告：\n{vuln_info}", difficulty: "easy",   tags: ["漏洞报告","CVSS","CVE"],             estimatedTime: 15, order: 2, isPublished: true },
    { id: 10, categoryId: 4, title: "AI辅助代码审计",          content: "使用大模型（Kimi/DeepSeek）辅助代码审计：将代码片段输入AI，让其识别潜在漏洞。关键技巧：明确上下文、分模块审计、交叉验证AI结果。", promptTemplate: "请使用DeepSeek对以下代码进行安全审计，重点关注{focus_area}：\n\`\`\`{code}\`\`\`", difficulty: "easy",   tags: ["AI","代码审计","辅助分析"],         estimatedTime: 15, order: 1, isPublished: true },
    { id: 11, categoryId: 4, title: "提示词工程与安全",        content: "面向安全的提示词设计：角色设定（安全专家）、上下文注入（CVE背景）、输出格式（漏洞报告模板）。避免：模糊指令、过宽范围、忽略幻觉。", promptTemplate: "请为以下安全分析任务设计一个高质量的提示词：\n任务：{task}", difficulty: "easy",   tags: ["提示词","Prompt","AI安全"],         estimatedTime: 15, order: 2, isPublished: true },
    { id: 12, categoryId: 4, title: "AI辅助漏洞挖掘实战",      content: "结合AI进行漏洞挖掘的完整工作流：信息收集 → AI分析 → 人工验证 → PoC编写 → 报告提交。AI的角色是加速而非替代。", promptTemplate: "请帮我设计一个使用AI辅助挖掘{target_type}漏洞的完整工作流。", difficulty: "hard",  tags: ["AI","漏洞挖掘","工作流"],             estimatedTime: 35, order: 3, isPublished: true },
  ]);

`;

content = content.replace(oldBlock, newBlock);

fs.writeFileSync('db/seed.ts', content, 'utf-8');
console.log('Done!');
