import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { digitalChats, classroomMaterials, assignmentRecords } from "@db/schema";
import { eq, desc, and } from "drizzle-orm";
import { getAIProvider, getSystemPrompt, type ChatMessage } from "./lib/ai-service";

/** digitalChats.messages JSON 列中存储的单条消息结构 */
interface StoredChatMessage {
  role: string;
  content: string;
  timestamp?: string;
}

export const digitalRouter = createRouter({
  // 获取课堂资料列表
  materials: authedQuery.query(async () => {
    const db = getDb();
    return db.select().from(classroomMaterials)
      .orderBy(desc(classroomMaterials.createdAt));
  }),

  // 创建课堂资料（教师）
  createMaterial: authedQuery
    .input(z.object({
      title: z.string().min(1).max(255),
      type: z.enum(["ppt", "audio", "video", "document", "code"]),
      content: z.string().optional(),
      fileUrl: z.string().optional(),
      fileSize: z.number().optional(),
      parsedContent: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [result] = await db.insert(classroomMaterials).values({
        ...input,
        createdBy: ctx.user.id,
      });
      return { id: Number(result.insertId), success: true };
    }),

  // 获取我的会话列表
  myChats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select().from(digitalChats)
      .where(eq(digitalChats.studentId, ctx.user.id))
      .orderBy(desc(digitalChats.updatedAt));
  }),

  // 创建会话
  createChat: authedQuery
    .input(z.object({
      sessionType: z.enum(["pre_actor", "virtual_classmate", "layered_mentor", "defense_judge", "question_assistant", "range_officer"]).default("pre_actor"),
      materialId: z.number().optional(),
      title: z.string().optional(),
      initialMessage: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const messages = input.initialMessage 
        ? [{ role: "user", content: input.initialMessage, timestamp: new Date().toISOString() }]
        : [];
      
      const [result] = await db.insert(digitalChats).values({
        studentId: ctx.user.id,
        sessionType: input.sessionType,
        materialId: input.materialId,
        title: input.title || "新会话",
        messages,
        context: { materialId: input.materialId },
      });
      return { id: Number(result.insertId), success: true };
    }),

  // 发送消息
  sendMessage: authedQuery
    .input(z.object({
      chatId: z.number(),
      message: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [chat] = await db.select().from(digitalChats)
        .where(and(
          eq(digitalChats.id, input.chatId),
          eq(digitalChats.studentId, ctx.user.id)
        ));

      if (!chat) return { error: "Chat not found" };

      const messages = [...(chat.messages as StoredChatMessage[])];
      messages.push({
        role: "user",
        content: input.message,
        timestamp: new Date().toISOString(),
      });

      // Build chat history for AI provider (last 20 messages as context)
      const historyMessages: ChatMessage[] = messages
        .slice(-20)
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      // Prepend system prompt for this session type
      const systemPrompt = getSystemPrompt(chat.sessionType || "question_assistant");
      const fullMessages: ChatMessage[] = [
        { role: "system", content: systemPrompt },
        ...historyMessages,
      ];

      let aiResponse: string;
      try {
        const provider = getAIProvider();
        aiResponse = await provider.chat(fullMessages, { temperature: 0.7, maxTokens: 1024 });
        if (!aiResponse.trim()) {
          throw new Error("Empty response from AI provider");
        }
      } catch (err) {
        console.error("[AI] Chat failed:", err instanceof Error ? err.message : err);
        aiResponse = "抱歉，AI助手暂时无法响应。请稍后再试，或者尝试重新描述你的问题。";
      }

      messages.push({
        role: "assistant",
        content: aiResponse,
        timestamp: new Date().toISOString(),
      });

      // 首条用户消息时，用消息内容自动生成会话标题，避免列表里全是“新会话”
      const isFirstUserMessage = (chat.messages as StoredChatMessage[]).filter((m) => m.role === "user").length === 0;
      const autoTitle = isFirstUserMessage
        ? input.message.replace(/\s+/g, " ").trim().slice(0, 16) || chat.title
        : chat.title;

      await db.update(digitalChats)
        .set({ messages, title: autoTitle, updatedAt: new Date() })
        .where(eq(digitalChats.id, input.chatId));

      return { success: true, response: aiResponse };
    }),

  // 获取会话详情
  chatDetail: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [chat] = await db.select().from(digitalChats)
        .where(and(
          eq(digitalChats.id, input.id),
          eq(digitalChats.studentId, ctx.user.id)
        ));
      return chat;
    }),

  // 删除会话
  deleteChat: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db.delete(digitalChats)
        .where(and(
          eq(digitalChats.id, input.id),
          eq(digitalChats.studentId, ctx.user.id)
        ));
      return { success: true };
    }),

  // 生成作业
  generateAssignment: authedQuery
    .input(z.object({
      atomIds: z.array(z.number()),
      difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();

      const difficultyDesc: Record<string, string> = {
        easy: "入门级（基础概念题，10分/题）",
        medium: "进中级（代码审计和分析题，20分/题）",
        hard: "挑战级（高级漏洞利用和工具设计，30分/题）",
      };

      const systemPrompt = [
        "你是一个网络安全教学作业生成助手。",
        "请根据以下要求生成3道练习题。",
        "",
        `难度：${difficultyDesc[input.difficulty]}`,
        `相关知识点：${input.atomIds.join(", ")}`,
        "",
        "请用JSON格式输出，格式如下：",
        '[{"question": "题目内容", "type": "题目类型(easy/medium/hard)", "maxScore": 分数}]',
        "",
        "只输出JSON数组，不要包含其他文字。题目内容用中文，代码部分用英文。",
      ].join("\n");

      let questions: Array<{ id: number; question: string; type: string; maxScore: number }>;

      try {
        const provider = getAIProvider();
        const raw = await provider.chat(
          [{ role: "system", content: systemPrompt }, { role: "user", content: "请生成3道题目。" }],
          { temperature: 0.8, maxTokens: 1500 },
        );
        // Extract JSON array from response (strip markdown fences if present)
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as Array<{ question: string; type?: string; maxScore?: number }>;
          questions = parsed.slice(0, 3).map((q, i) => ({
            id: i + 1,
            question: q.question,
            type: q.type ?? input.difficulty,
            maxScore: q.maxScore ?? (input.difficulty === "easy" ? 10 : input.difficulty === "medium" ? 20 : 30),
          }));
        } else {
          throw new Error("No JSON array found in AI response");
        }
      } catch (err) {
        console.error("[AI] Assignment generation failed:", err instanceof Error ? err.message : err);
        // Fallback to template questions
        const fallbackTemplates: Record<string, string[]> = {
          easy: [
            "请描述什么是缓冲区溢出漏洞，并给出防范措施。",
            "列举三种常见的Web安全漏洞及其防御方法。",
            "解释SQL注入的基本原理和防御方法。",
          ],
          medium: [
            "分析以下代码的XXE漏洞并给出修复方案：<code><parser>parse(input)</parser></code>",
            "请设计一个安全的用户认证系统，说明如何防范常见的认证攻击。",
            "给定一段存在SQL注入的代码，请找出漏洞并编写安全版本。",
          ],
          hard: [
            "针对给定的二进制程序，使用逆向工程技术找到漏洞并编写ROP链。",
            "分析以下内核驱动代码中的UAF漏洞并编写提权利用。",
            "设计一个自动化的漏洞挖掘工具框架，说明关键模块的实现思路。",
          ],
        };
        const templateQs = fallbackTemplates[input.difficulty] ?? fallbackTemplates.medium;
        questions = templateQs.map((q, i) => ({
          id: i + 1,
          question: q,
          type: input.difficulty,
          maxScore: input.difficulty === "easy" ? 10 : input.difficulty === "medium" ? 20 : 30,
        }));
      }

      const [result] = await db.insert(assignmentRecords).values({
        studentId: ctx.user.id,
        atomIds: input.atomIds,
        difficulty: input.difficulty,
        questions,
        status: "generated",
      });

      return { id: Number(result.insertId), questions };
    }),

  // 提交作业答案
  submitAssignment: authedQuery
    .input(z.object({
      id: z.number(),
      answers: z.array(z.object({
        questionId: z.number(),
        answer: z.string(),
      })),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db.update(assignmentRecords)
        .set({
          studentAnswers: input.answers,
          status: "submitted",
        })
        .where(and(
          eq(assignmentRecords.id, input.id),
          eq(assignmentRecords.studentId, ctx.user.id)
        ));
      return { success: true };
    }),

  // 获取我的作业
  myAssignments: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select().from(assignmentRecords)
      .where(eq(assignmentRecords.studentId, ctx.user.id))
      .orderBy(desc(assignmentRecords.createdAt));
  }),
});
