import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { assessmentRecords, integrityChecks, users } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export const assessmentRouter = createRouter({
  // 获取学生列表（教师/管理员，用于显示名字）
  studentList: authedQuery.query(async ({ ctx }) => {
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") return [];
    const db = getDb();
    const allUsers = await db.select({ id: users.id, name: users.name, unionId: users.unionId }).from(users);
    return allUsers.filter((u) => u.name !== null);
  }),

  // 创建评估记录（教师）
  createAssessment: authedQuery
    .input(z.object({
      studentId: z.number(),
      assignmentId: z.number().optional(),
      questioningAbility: z.number().min(0).max(100).default(0),
      errorCorrection: z.number().min(0).max(100).default(0),
      operationAbility: z.number().min(0).max(100).default(0),
      designAbility: z.number().min(0).max(100).default(0),
      knowledgeDecay: z.number().min(0).max(100).default(0),
      academicIntegrity: z.number().min(0).max(100).default(100),
      details: z.record(z.string(), z.any()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const overallScore = Math.round(
        (input.questioningAbility * 0.2) +
        (input.errorCorrection * 0.2) +
        (input.operationAbility * 0.2) +
        (input.designAbility * 0.2) +
        (100 - input.knowledgeDecay) * 0.1 +
        (input.academicIntegrity) * 0.1
      );
      
      const [result] = await db.insert(assessmentRecords).values({
        ...input,
        overallScore,
        evaluatedBy: ctx.user.id,
      });
      return { id: Number(result.insertId), overallScore, success: true };
    }),

  // 获取学生评估记录
  getStudentAssessment: authedQuery
    .input(z.object({ studentId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [record] = await db.select().from(assessmentRecords)
        .where(eq(assessmentRecords.studentId, input.studentId))
        .orderBy(desc(assessmentRecords.createdAt));
      return record || null;
    }),

  // 获取我的评估
  myAssessment: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [record] = await db.select().from(assessmentRecords)
      .where(eq(assessmentRecords.studentId, ctx.user.id))
      .orderBy(desc(assessmentRecords.createdAt));
    return record || null;
  }),

  // 获取所有评估（教师/管理员）
  allAssessments: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") {
      return [];
    }
    return db.select().from(assessmentRecords)
      .orderBy(desc(assessmentRecords.createdAt));
  }),

  // 创建诚信检测记录
  createIntegrityCheck: authedQuery
    .input(z.object({
      studentId: z.number(),
      checkType: z.enum(["digital_similarity", "process_trace", "pattern_analysis"]),
      targetId: z.number().optional(),
      similarityScore: z.number().default(0),
      details: z.record(z.string(), z.any()).optional(),
      riskLevel: z.enum(["low", "medium", "high", "critical"]).default("low"),
      isFlagged: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [result] = await db.insert(integrityChecks).values({
        ...input,
        reviewedBy: ctx.user.id,
      });
      return { id: Number(result.insertId), success: true };
    }),

  // 获取学生诚信检测记录
  getStudentIntegrity: authedQuery
    .input(z.object({ studentId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      return db.select().from(integrityChecks)
        .where(eq(integrityChecks.studentId, input.studentId))
        .orderBy(desc(integrityChecks.createdAt));
    }),

  // 获取所有诚信检测（教师/管理员）
  allIntegrityChecks: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") {
      return [];
    }
    return db.select().from(integrityChecks)
      .orderBy(desc(integrityChecks.createdAt));
  }),

  // 获取仪表盘统计数据（教师/管理员）
  dashboardStats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (ctx.user.role !== "teacher" && ctx.user.role !== "admin") {
      return null;
    }
    
    const allAssessments = await db.select().from(assessmentRecords);
    const allIntegrity = await db.select().from(integrityChecks);
    const allUsers = await db.select().from(users);
    
    const students = allUsers.filter(u => u.role === "student");
    const avgScore = allAssessments.length > 0
      ? Math.round(allAssessments.reduce((sum, a) => sum + (a.overallScore || 0), 0) / allAssessments.length)
      : 0;
    
    const flaggedCount = allIntegrity.filter(i => i.isFlagged).length;
    
    return {
      totalStudents: students.length,
      totalAssessments: allAssessments.length,
      averageScore: avgScore,
      flaggedCases: flaggedCount,
      avgDimensions: {
        questioning: Math.round(allAssessments.reduce((sum, a) => sum + (a.questioningAbility || 0), 0) / Math.max(allAssessments.length, 1)),
        errorCorrection: Math.round(allAssessments.reduce((sum, a) => sum + (a.errorCorrection || 0), 0) / Math.max(allAssessments.length, 1)),
        operation: Math.round(allAssessments.reduce((sum, a) => sum + (a.operationAbility || 0), 0) / Math.max(allAssessments.length, 1)),
        design: Math.round(allAssessments.reduce((sum, a) => sum + (a.designAbility || 0), 0) / Math.max(allAssessments.length, 1)),
        knowledge: Math.round(allAssessments.reduce((sum, a) => sum + (100 - (a.knowledgeDecay || 0)), 0) / Math.max(allAssessments.length, 1)),
        integrity: Math.round(allAssessments.reduce((sum, a) => sum + (a.academicIntegrity || 0), 0) / Math.max(allAssessments.length, 1)),
      },
    };
  }),

  // 更新诚信检测审核
  reviewIntegrity: authedQuery
    .input(z.object({
      id: z.number(),
      riskLevel: z.enum(["low", "medium", "high", "critical"]),
      isFlagged: z.boolean(),
      reviewNote: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db.update(integrityChecks)
        .set({
          riskLevel: input.riskLevel,
          isFlagged: input.isFlagged,
          reviewNote: input.reviewNote,
          reviewedBy: ctx.user.id,
        })
        .where(eq(integrityChecks.id, input.id));
      return { success: true };
    }),
});
