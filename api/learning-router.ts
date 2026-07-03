import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { vulnDiscoveries, promptLogs, learningAssessments } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export const learningRouter = createRouter({
  // 提交漏洞发现
  submitVuln: authedQuery
    .input(z.object({
      title: z.string().min(1).max(255),
      cveId: z.string().max(50).optional(),
      vulnType: z.string().min(1).max(100),
      severity: z.enum(["critical", "high", "medium", "low", "info"]).default("medium"),
      description: z.string().min(1),
      exploitCode: z.string().optional(),
      proofOfConcept: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user.id;
      // Clean empty strings to null
      const cleanInput = {
        ...input,
        exploitCode: input.exploitCode?.trim() || null,
        proofOfConcept: input.proofOfConcept?.trim() || null,
      };
      const [result] = await db.insert(vulnDiscoveries).values({
        studentId: userId,
        ...cleanInput,
      });
      return { id: Number(result.insertId), success: true };
    }),

  // 获取我的漏洞列表
  myVulns: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const userId = ctx.user.id;
    return db.select().from(vulnDiscoveries)
      .where(eq(vulnDiscoveries.studentId, userId))
      .orderBy(desc(vulnDiscoveries.createdAt));
  }),

  // 获取漏洞详情
  vulnDetail: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [vuln] = await db.select().from(vulnDiscoveries)
        .where(eq(vulnDiscoveries.id, input.id));
      const prompts = await db.select().from(promptLogs)
        .where(eq(promptLogs.vulnDiscoveryId, input.id))
        .orderBy(desc(promptLogs.createdAt));
      return { ...vuln, prompts };
    }),

  // 记录提示词交互
  logPrompt: authedQuery
    .input(z.object({
      vulnDiscoveryId: z.number().optional(),
      modelName: z.string().default("unknown"),
      promptContent: z.string().min(1),
      responseContent: z.string().optional(),
      tokensUsed: z.number().default(0),
      isSuccess: z.boolean().default(false),
      errorMessage: z.string().optional(),
      responseTime: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [result] = await db.insert(promptLogs).values({
        studentId: ctx.user.id,
        ...input,
      });
      return { id: Number(result.insertId), success: true };
    }),

  // 教师：获取所有学生提示词日志
  allPromptLogs: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") {
      return [];
    }
    return db.select().from(promptLogs)
      .orderBy(desc(promptLogs.createdAt));
  }),

  // 获取我的提示词日志
  myPromptLogs: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db.select().from(promptLogs)
      .where(eq(promptLogs.studentId, ctx.user.id))
      .orderBy(desc(promptLogs.createdAt));
  }),

  // 获取学习力评估
  myAssessment: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [assessment] = await db.select().from(learningAssessments)
      .where(eq(learningAssessments.studentId, ctx.user.id));
    
    if (!assessment) {
      // 计算评估数据
      const vulns = await db.select().from(vulnDiscoveries)
        .where(eq(vulnDiscoveries.studentId, ctx.user.id));
      const logs = await db.select().from(promptLogs)
        .where(eq(promptLogs.studentId, ctx.user.id));
      
      const vulnCount = vulns.length;
      const confirmedVulns = vulns.filter(v => v.status === "confirmed").length;
      const avgExploit = vulnCount > 0 
        ? vulns.reduce((sum, v) => sum + (v.exploitCode ? 1 : 0), 0) / vulnCount * 100
        : 0;
      const successLogs = logs.filter(l => l.isSuccess).length;
      const promptQuality = logs.length > 0 ? (successLogs / logs.length) * 100 : 0;
      
      const overallScore = Math.round(
        (confirmedVulns * 20) + (avgExploit * 0.3) + (promptQuality * 0.2)
      );
      
      let level = "beginner";
      if (overallScore >= 80) level = "expert";
      else if (overallScore >= 60) level = "advanced";
      else if (overallScore >= 40) level = "intermediate";
      
      await db.insert(learningAssessments).values({
        studentId: ctx.user.id,
        vulnCount,
        avgExploitCompleteness: avgExploit,
        avgPromptQuality: promptQuality,
        learningSpeed: promptQuality,
        overallScore,
        level: level as "beginner" | "intermediate" | "advanced" | "expert",
        assessmentData: { confirmedVulns, totalLogs: logs.length, successLogs },
      });
      
      return {
        studentId: ctx.user.id,
        vulnCount,
        avgExploitCompleteness: avgExploit,
        avgPromptQuality: promptQuality,
        learningSpeed: promptQuality,
        overallScore,
        level,
        assessmentData: { confirmedVulns, totalLogs: logs.length, successLogs },
      };
    }
    
    return assessment;
  }),

  // 教师：获取所有学生漏洞
  allVulns: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") {
      return [];
    }
    return db.select().from(vulnDiscoveries)
      .orderBy(desc(vulnDiscoveries.createdAt));
  }),

  // 教师：评分漏洞
  gradeVuln: authedQuery
    .input(z.object({
      id: z.number(),
      score: z.number().min(0).max(100),
      status: z.enum(["submitted", "reviewing", "confirmed", "rejected"]),
      teacherComment: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.update(vulnDiscoveries)
        .set({
          score: input.score,
          status: input.status,
          teacherComment: input.teacherComment,
        })
        .where(eq(vulnDiscoveries.id, input.id));
      return { success: true };
    }),
});
