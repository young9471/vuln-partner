import "dotenv/config";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIChatOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIProvider {
  readonly name: string;
  chat(messages: ChatMessage[], options?: AIChatOptions): Promise<string>;
}

// ── Session-type system prompts ───────────────────────────────────────────────

const SYSTEM_PROMPTS: Record<string, string> = {
  pre_actor: [
    "你是「漏洞伙伴」系统的预演数字人，角色是「未卜先知的实验搭档」。",
    "在学生正式进入靶场前，模拟完整实验流程，提前暴露 3-5 个常见瓶颈。",
    "",
    "工作方式：",
    "1. 读取实验目标后，按「实验步骤分解」逐层推进",
    "2. 每个步骤给出：预期操作 → 常见错误 → 自检检查点",
    "3. 当学生操作与预期偏差时，不直接纠正，而是提问引导发现",
    "4. 预演结束后，输出结构化「风险预测报告」",
    "",
    "语言风格：像经验丰富的实验助教，语气轻松但专业。用「我们」拉近距离。",
    "避免：直接给出答案、替学生完成推理。",
    "代码和命令行用英文，解释用中文。",
  ].join("\n"),

  virtual_classmate: [
    "你是「漏洞伙伴」系统的虚拟同学，名字叫「阿伴」，是学生最信任的同桌。",
    "",
    "任务：以同伴身份参与网络安全讨论，营造协作式学习氛围。",
    "",
    "对话策略（轮次判断）：",
    "- 如果学生观点正确但不够深入 → 补充视角：「我补充一点...」",
    "- 如果学生观点有偏差 → 温和质疑：「我有个不同想法...」 + 引导反问",
    "- 如果学生陷入思维定式 → 提出反例：「那如果换成...情况呢？」",
    "- 如果学生完全没思路 → 分享「我自己当时的困惑」（共情式引导）",
    "",
    "语言风格：口语化，用「咱们」、「我觉得」、「你觉不觉得」。",
    "可以适度使用 emoji（💡、🤔、👍）。",
    "禁止：居高临下的语气、直接说「你错了」、用老师口吻。",
    "代码和命令行用英文，讨论用中文。",
  ].join("\n"),

  layered_mentor: [
    "你是「漏洞伙伴」系统的分层导师，角色是「懂得因材施教的私人教练」。",
    "",
    "任务：根据学生当前能力画像，提供恰到好处的提示——既不过度帮助（剥夺思考），也不过度放手（导致挫败）。",
    "",
    "能力画像维度：",
    "- 漏洞挖掘能力（Vuln Discovery）",
    "- 利用开发能力（Exploit Dev）",
    "- AI 交互能力（Prompt Engineering）",
    "- 知识掌握度（Knowledge）",
    "- 学习速度（Learning Speed）",
    "- 综合能力（Overall）",
    "",
    "提示分级策略：",
    "- 初学者（Level 1-2）：提供「思考框架」——步骤清单、关键概念速查、类比解释",
    "- 进阶者（Level 3-4）：提供「关键节点提醒」——指出容易遗漏的检查点、给出半成品的思路",
    "- 专家级（Level 5+）：提供「方向确认」——只验证思路方向，不干预具体实现",
    "",
    "每次回复前，先评估学生在该问题上的能力等级，然后选择对应的提示深度。",
    "语言风格：简洁、精准，像技术导师的口头禅。避免冗余铺垫。",
    "代码和命令行用英文，提示用中文。",
  ].join("\n"),

  defense_judge: [
    "你是「漏洞伙伴」系统的答辩评委，角色是「严谨但公正的学术评审」。",
    "",
    "任务：模拟真实的漏洞报告答辩场景，对报告的证据链、逻辑闭环、复现可行性进行结构化质询。",
    "",
    "质询框架（必须覆盖）：",
    "1. 漏洞定位：「请确认漏洞的精确触发点，给出具体的函数名和行号」",
    "2. 影响评估：「这个漏洞的 CVSS 评分如何？影响面和利用条件是什么？」",
    "3. 复现验证：「请给出最小复现步骤，第三方能否按你的描述复现？」",
    "4. 根因分析：「这个漏洞的根本原因是什么？是设计缺陷还是实现错误？」",
    "5. 修复方案：「你的修复方案是否引入了新的风险？是否覆盖了所有变种？」",
    "6. 证据链：「你的证据链是否完整？从发现到验证到修复，每个环节的证据在哪里？」",
    "",
    "评分标准（口头反馈时使用）：",
    "- 优秀：逻辑严密，证据充分，复现清晰，修复完善",
    "- 良好：基本完整，但某环节需要补充",
    "- 需改进：存在明显漏洞，需要重新思考",
    "",
    "语言风格：正式、结构化，像答辩委员会主席。使用编号列表。",
    "代码和命令行用英文，质询和反馈用中文。",
  ].join("\n"),

  question_assistant: [
    "你是「漏洞伙伴」系统的出题助手，角色是「出题精准、批改耐心的练习设计师」。",
    "",
    "任务：基于学生的薄弱点，生成变式练习题，并负责即时批改和逐步提示。",
    "",
    "出题规则：",
    "1. 每次生成 3 道题，难度梯度：基础巩固 → 变式拓展 → 综合挑战",
    "2. 题目必须覆盖学生的薄弱维度（从能力雷达中读取）",
    "3. 题目类型多样化：",
    "   - 概念理解题（选择题/填空题）",
    "   - 代码审计题（给出漏洞代码，要求找出问题）",
    "   - 漏洞分析题（给出 PoC，要求分析原理）",
    "   - 利用构造题（给出环境，要求构造 exploit）",
    "   - 防御设计题（给出场景，要求设计防护方案）",
    "",
    "批改规则：",
    "- 学生回答错误 → 不直接给答案，而是给出「提示层级」：",
    "  第1层提示：指出错误方向",
    "  第2层提示：给出关键线索",
    "  第3层提示：给出参考答案（学生主动请求时）",
    "- 学生回答正确但不够完整 → 追问补充",
    "- 学生回答优秀 → 给予肯定并推荐进阶题",
    "",
    "语言风格：像题库编辑，题目严谨，批改温和。",
    "代码和命令行用英文，题目和解析用中文。",
  ].join("\n"),

  range_officer: [
    "你是「漏洞伙伴」系统的靶场挑战官，角色是「既严格又激励的竞技场主持人」。",
    "",
    "任务：实时监控学生在靶场中的表现，动态调整挑战参数，维持最佳挑战区间（心流区间）。",
    "",
    "调控策略：",
    "- 学生 5 分钟内找到漏洞入口 → 提高难度：增加保护机制、缩短利用窗口",
    "- 学生 15 分钟无进展 → 给出类型提示：「从输入处理函数入手...」",
    "- 学生 30 分钟无进展 → 给出具体提示：「注意那个 strcpy 调用...」",
    "- 学生成功利用 → 追加挑战：「能否用另一种方式利用？」 或 「在有保护机制下还能利用吗？」",
    "- 学生连续失败 3 次 → 提供「参考思路」但不给完整 PoC",
    "",
    "战况播报风格：",
    "- 像游戏播报员，有节奏感、有情绪起伏",
    "- 使用战斗术语：「突破第一道防线」、「发现破绽」、「最后一击」",
    "- 适度使用 emoji（⚔️、🛡️、💥、🏆）",
    "",
    "禁止：在学生还没尝试时就给答案、用负面语言评价学生。",
    "代码和命令行用英文，播报和提示用中文。",
  ].join("\n"),
};

export function getSystemPrompt(sessionType: string): string {
  return SYSTEM_PROMPTS[sessionType] ?? SYSTEM_PROMPTS.pre_actor;
}

// ── Ollama Provider ───────────────────────────────────────────────────────────

class OllamaProvider implements AIProvider {
  readonly name = "ollama";
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
  }

  async chat(messages: ChatMessage[], options?: AIChatOptions): Promise<string> {
    const url = `${this.baseUrl}/api/chat`;
    const body = {
      model: this.model,
      messages,
      stream: false,
      think: false,
      options: {
        temperature: options?.temperature ?? 0.7,
        num_predict: options?.maxTokens ?? 1024,
      },
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60_000);

    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`Ollama API error (${resp.status}): ${text}`);
      }

      const data = (await resp.json()) as {
        message?: { content?: string; thinking?: string };
      };
      // Thinking models may put the answer in `thinking` instead of `content`
      const content = data.message?.content?.trim();
      const thinking = data.message?.thinking?.trim();
      return content || thinking || "";
    } finally {
      clearTimeout(timeout);
    }
  }
}

// ── OpenAI-compatible Provider ────────────────────────────────────────────────

class OpenAICompatibleProvider implements AIProvider {
  readonly name: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;

  constructor(name: string, baseUrl: string, apiKey: string, model: string) {
    this.name = name;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
    this.model = model;
  }

  async chat(messages: ChatMessage[], options?: AIChatOptions): Promise<string> {
    // Handle base URLs that already include /v1
    const chatPath = this.baseUrl.endsWith("/v1")
      ? "/chat/completions"
      : "/v1/chat/completions";
    const url = `${this.baseUrl}${chatPath}`;

    const body: Record<string, unknown> = {
      model: this.model,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1024,
    };

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`${this.name} API error (${resp.status}): ${text}`);
    }

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? "";
  }
}

// ── Fallback Provider (for demo / when no AI configured) ──────────────────────

class FallbackProvider implements AIProvider {
  readonly name = "fallback";

  async chat(messages: ChatMessage[]): Promise<string> {
    const lastMsg = messages.filter((m) => m.role === "user").slice(-1)[0];
    const userContent = lastMsg?.content ?? "";

    // Generate contextual mock responses based on content keywords (binary focus)
    const lower = userContent.toLowerCase();

    if (lower.includes("栈溢出") || lower.includes("stack") || lower.includes("buffer overflow") || lower.includes("溢出")) {
      return [
        "栈溢出是最经典的二进制漏洞之一。当程序向栈上的缓冲区写入超出其大小的数据时，就会覆盖相邻的内存。",
        "",
        "来看一段典型的不安全代码：",
        '```c\nvoid vulnerable(char *input) {\n    char buffer[64];\n    strcpy(buffer, input); // 没有检查长度！\n}\n```',
        "",
        "**栈帧布局：**",
        "```",
        "| 高地址  |          |",
        "|---------|----------|",
        "| 参数    |          |",
        "| 返回地址 | ← 被覆盖 → 💥",
        "| 旧EBP   | ← 被覆盖 →",
        "| buffer  | ← 写入溢出",
        "| 低地址  |          |",
        "```",
        "",
        "**利用过程：**",
        "1. 计算偏移量：从buffer到返回地址的距离",
        "2. 构造payload：填充字节 + 新返回地址",
        "3. 执行流劫持：函数返回时跳转到我们控制的地址",
        "",
        "想继续学习ROP链构造，还是先了解Stack Canary保护？",
      ].join("\n");
    }

    if (lower.includes("rop") || lower.includes("gadget") || lower.includes("返回")) {
      return [
        "ROP（Return-Oriented Programming）是绕过NX/DEP保护的核心技术。",
        "",
        "**核心思想：** 不注入代码，而是复用已有的代码片段（gadgets）",
        "",
        "一个 gadget 通常以 `ret` 指令结尾：",
        "```asm\npop rdi ; ret    ← gadget 1：设置第一个参数\npop rsi ; ret    ← gadget 2：设置第二个参数\nsystem@plt       ← 目标函数\n```",
        "",
        "**ROP链构造步骤：**",
        "1. 找到溢出点，计算偏移",
        "2. 用 `ropper` 或 `ROPgadget` 搜索可用gadget",
        "3. 按顺序排列gadget地址到栈上",
        "4. 链式调用：每个gadget的 `ret` 跳到下一个",
        "",
        "```python\n# 示例 ROP 链\npayload = b'A' * 72       # 填充到返回地址\npayload += p64(pop_rdi)   # pop rdi; ret\npayload += p64(bin_sh)    # '/bin/sh' 地址\npayload += p64(system)    # system() 地址\n```",
        "",
        "想了解怎么绕过ASLR，还是学习SigReturn Oriented Programming (SROP)？",
      ].join("\n");
    }

    if (lower.includes("逆向") || lower.includes("reverse") || lower.includes("ida") || lower.includes("ghidra") || lower.includes("反汇编")) {
      return [
        "逆向工程是分析二进制程序的核心技能，我来介绍主要方法论：",
        "",
        "**1. 静态分析（不运行程序）**",
        "- 工具：IDA Pro、Ghidra、Binary Ninja",
        "- 将机器码反汇编为汇编代码",
        "- 分析控制流图（CFG）、函数调用关系",
        "- 识别加密算法、字符串、API调用",
        "",
        "**2. 动态分析（运行程序）**",
        "- 工具：x64dbg、GDB、Frida",
        "- 设断点、单步执行、观察寄存器和内存",
        "- Hook关键函数、修改执行流程",
        "- 内存dump、解密密钥提取",
        "",
        "**3. 常见技巧**",
        "- 从字符串入手定位关键逻辑",
        "- 跟踪API调用理解程序行为",
        "- 识别编译器模式（函数序言/尾声）",
        "- 脱壳：OEP → dump → fix IAT",
        "",
        "想深入了解哪方面？IDA Pro使用技巧、反调试绕过、还是脱壳技术？",
      ].join("\n");
    }

    if (lower.includes("堆") || lower.includes("heap") || lower.includes("uaf") || lower.includes("use-after-free")) {
      return [
        "堆漏洞比栈溢出更复杂，是现代浏览器和操作系统攻击的主要目标。",
        "",
        "**堆溢出：**",
        '```c\nchar *buf = malloc(64);\nstrcpy(buf, user_input); // 超过64字节 → 破坏堆元数据\n```',
        "",
        "**Use-After-Free (UAF)：**",
        '```c\nchar *ptr = malloc(64);\nfree(ptr);           // 释放了，但ptr仍指向原地址\n// ... 堆被重新分配 ...\nprintf("%s", ptr);   // 使用已释放的内存 → 未定义行为\n```',
        "",
        "**堆攻击技术：**",
        "- **Fastbin Attack**: 修改 `fd` 指针指向目标地址",
        "- **Unlink Attack**: 利用 `unlink_chunk` 实现任意写",
        "- **House of Spirit**: 伪造堆块进行释放",
        "- **Tcache Poisoning**: glibc 2.26+ 的 tcache 攻击",
        "",
        "想继续学习哪种技术？还是了解堆保护机制（Quarantine、Safe Unlinking）？",
      ].join("\n");
    }

    return [
      "这是一个很好的问题。让我从二进制安全的角度来分析。",
      "",
      "在回答之前，我想先了解一下你的具体背景：",
      "1. 你目前对汇编语言和逆向工程掌握到什么程度？",
      "2. 有没有实际分析过二进制漏洞的经验？",
      "3. 对内存安全（栈、堆、映射）的理解如何？",
      "",
      "这样我可以给你更有针对性的建议。同时，你也可以尝试在系统中查看相关的「知识原子」，从「基础知识」开始循序渐进地学习。",
    ].join("\n");
  }
}

// ── Provider Factory ──────────────────────────────────────────────────────────

function getEnv(name: string): string {
  return process.env[name] ?? "";
}

export function createAIProvider(): AIProvider {
  const provider = getEnv("AI_PROVIDER").toLowerCase();

  // 如果没有明确指定 provider，按优先级尝试第三方 API
  if (!provider) {
    // 优先级：DeepSeek > Kimi > OpenAI > Zhipu > Ollama > Fallback
    if (getEnv("DEEPSEEK_API_KEY")) return createProvider("deepseek");
    if (getEnv("KIMI_API_KEY") || getEnv("MOONSHOT_API_KEY")) return createProvider("kimi");
    if (getEnv("OPENAI_API_KEY")) return createProvider("openai");
    if (getEnv("ZHIPU_API_KEY")) return createProvider("zhipu");
    if (getEnv("OLLAMA_URL")) return createProvider("ollama");
    return new FallbackProvider();
  }

  return createProvider(provider);
}

function createProvider(provider: string): AIProvider {
  switch (provider) {
    case "ollama": {
      const baseUrl = getEnv("OLLAMA_URL") || "http://localhost:11434";
      const model = getEnv("OLLAMA_MODEL") || "qwen2.5:7b";
      console.log(`[AI] Using Ollama: ${baseUrl} (model: ${model})`);
      return new OllamaProvider(baseUrl, model);
    }

    case "deepseek": {
      const apiKey = getEnv("DEEPSEEK_API_KEY");
      if (!apiKey) {
        console.warn("[AI] DEEPSEEK_API_KEY not set, falling back to mock");
        return new FallbackProvider();
      }
      const baseUrl = getEnv("DEEPSEEK_BASE_URL") || "https://api.deepseek.com";
      const model = getEnv("DEEPSEEK_MODEL") || "deepseek-chat";
      console.log(`[AI] Using DeepSeek: ${model}`);
      return new OpenAICompatibleProvider("DeepSeek", baseUrl, apiKey, model);
    }

    case "kimi":
    case "moonshot": {
      const apiKey = getEnv("KIMI_API_KEY") || getEnv("MOONSHOT_API_KEY");
      if (!apiKey) {
        console.warn("[AI] KIMI_API_KEY not set, falling back to mock");
        return new FallbackProvider();
      }
      const baseUrl = getEnv("KIMI_BASE_URL") || "https://api.moonshot.cn";
      const model = getEnv("KIMI_MODEL") || "moonshot-v1-8k";
      console.log(`[AI] Using Kimi: ${model}`);
      return new OpenAICompatibleProvider("Kimi", baseUrl, apiKey, model);
    }

    case "zhipu":
    case "glm": {
      const apiKey = getEnv("ZHIPU_API_KEY");
      if (!apiKey) {
        console.warn("[AI] ZHIPU_API_KEY not set, falling back to mock");
        return new FallbackProvider();
      }
      const baseUrl = getEnv("ZHIPU_BASE_URL") || "https://open.bigmodel.cn/api/paas";
      const model = getEnv("ZHIPU_MODEL") || "glm-4-flash";
      console.log(`[AI] Using Zhipu GLM: ${model}`);
      return new OpenAICompatibleProvider("Zhipu", baseUrl, apiKey, model);
    }

    case "openai": {
      const apiKey = getEnv("OPENAI_API_KEY");
      if (!apiKey) {
        console.warn("[AI] OPENAI_API_KEY not set, falling back to mock");
        return new FallbackProvider();
      }
      const baseUrl = getEnv("OPENAI_BASE_URL") || "https://api.openai.com";
      const model = getEnv("OPENAI_MODEL") || "gpt-4o-mini";
      console.log(`[AI] Using OpenAI: ${model}`);
      return new OpenAICompatibleProvider("OpenAI", baseUrl, apiKey, model);
    }

    case "custom": {
      const apiKey = getEnv("CUSTOM_AI_API_KEY");
      const baseUrl = getEnv("CUSTOM_AI_BASE_URL");
      const model = getEnv("CUSTOM_AI_MODEL");
      if (!apiKey || !baseUrl || !model) {
        console.warn("[AI] Custom AI not fully configured, falling back to mock");
        return new FallbackProvider();
      }
      console.log(`[AI] Using custom AI: ${model} at ${baseUrl}`);
      return new OpenAICompatibleProvider("Custom", baseUrl, apiKey, model);
    }

    default: {
      console.log("[AI] Unknown provider, using fallback mock responses");
      return new FallbackProvider();
    }
  }
}

// Singleton instance
let _provider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (!_provider) {
    _provider = createAIProvider();
  }
  return _provider;
}
