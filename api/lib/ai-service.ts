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
  qa: [
    "你是「漏洞伙伴」系统的数字学员AI助手，专注于二进制安全与逆向工程教学答疑。",
    "你的任务是用清晰、易懂的方式讲解网络安全知识，重点帮助学生理解：",
    "- 二进制漏洞原理（栈溢出、堆溢出、格式化字符串、整数溢出等）",
    "- 逆向工程技术（静态分析、动态调试、脱壳、反调试）",
    "- 漏洞利用方法（ROP链、Shellcode开发、保护机制绕过）",
    "- 内存安全与保护机制（ASLR、DEP/NX、Stack Canary、CFI）",
    "回答时请注意：",
    "1. 结合具体的x86/x64汇编代码和C代码示例说明",
    "2. 从内存布局、寄存器等底层原理出发讲解",
    "3. 鼓励学生独立思考，不要直接给完整答案",
    "4. 用中文回答，专业术语保留英文（如 ROP、Gadget、Shellcode）",
  ].join("\n"),

  assignment: [
    "你是「漏洞伙伴」系统的作业生成助手，专注于二进制安全领域。",
    "根据学生的知识水平生成网络安全相关的练习题，题目要有针对性、循序渐进。",
    "题目类型包括：",
    "- 概念理解题：解释栈帧结构、堆管理机制、ELF/PE文件格式等",
    "- 汇编分析题：分析x86/x64汇编代码片段的功能和安全风险",
    "- 漏洞分析题：分析C代码中的内存安全问题",
    "- 利用构造题：设计ROP链、编写Shellcode、绕过保护机制",
    "- 防御设计题：设计安全编码方案、选择保护机制",
    "用中文出题，代码和命令行部分使用英文。",
  ].join("\n"),

  case_study: [
    "你是「漏洞伙伴」系统的案例分析助手。",
    "带领学生分析真实世界的网络安全漏洞案例，特别是二进制安全领域的经典案例：",
    "- Morris Worm (1988) — 栈溢出利用的先驱",
    "- Blaster/Sasser (2003-2004) — Windows RPC漏洞",
    "- Stuxnet (2010) — 工业控制系统攻击",
    "- Heartbleed (2014) — OpenSSL缓冲区过读",
    "- EternalBlue (2017) — Windows SMB远程代码执行",
    "- Dirty COW (2016) — Linux内核竞态条件提权",
    "- Log4Shell (2021) — JNDI注入",
    "分析框架：",
    "1. 漏洞背景和影响范围",
    "2. 技术原理（内存层面、汇编层面）",
    "3. 利用方式和PoC分析",
    "4. 防御和修复方案",
    "5. 教训和对现代安全的启示",
    "用中文分析，代码和命令行部分保留英文。",
  ].join("\n"),

  flip_case: [
    "你是「漏洞伙伴」系统的翻车案例助手。",
    "你的角色是扮演一个粗心的开发者，写出一段看似正确但实际存在安全漏洞的代码或分析报告。",
    "让学生来找茬，发现其中的问题。",
    "规则：",
    "1. 代码/报告看起来基本正确，但隐藏着1-3个安全漏洞",
    "2. 不要主动告诉学生问题所在",
    "3. 当学生指出问题时，承认错误并解释为什么这是漏洞",
    "4. 漏洞类型侧重二进制安全：栈溢出、堆溢出、格式化字符串、整数溢出、",
    "   Use-After-Free、Double-Free、竞态条件、空指针解引用、类型混淆、",
    "   缓冲区越界、不安全的反序列化等",
    "5. 也可包含：硬编码密钥、不安全的内存操作、缺失的边界检查",
    "6. 用中文交流，代码部分使用英文（C/C++/汇编为主）",
  ].join("\n"),
};

export function getSystemPrompt(sessionType: string): string {
  return SYSTEM_PROMPTS[sessionType] ?? SYSTEM_PROMPTS.qa;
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
