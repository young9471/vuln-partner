import { z } from "zod";
import { createRouter, authedQuery, teacherOrAdminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  knowledgeCategories,
  knowledgeAtoms,
  studyPacks,
  studyRecords,
  users,
} from "@db/schema";
import { eq, desc, and, inArray, sql } from "drizzle-orm";

// ── Level system ─────────────────────────────────────────────────────────────

const LEVEL_THRESHOLDS = [
  { level: 1, xp: 0, title: "安全新手" },
  { level: 2, xp: 100, title: "漏洞探索者" },
  { level: 3, xp: 250, title: "代码审计员" },
  { level: 4, xp: 500, title: "逆向工程师" },
  { level: 5, xp: 800, title: "漏洞猎人" },
  { level: 6, xp: 1200, title: "攻防专家" },
  { level: 7, xp: 1800, title: "安全架构师" },
  { level: 8, xp: 2500, title: "漏洞研究员" },
  { level: 9, xp: 3500, title: "安全顾问" },
  { level: 10, xp: 5000, title: "安全大师" },
];

const XP_REWARDS = { easy: 20, medium: 35, hard: 50 };

function getLevelFromXp(xp: number) {
  let current = LEVEL_THRESHOLDS[0];
  for (const t of LEVEL_THRESHOLDS) {
    if (xp >= t.xp) current = t;
    else break;
  }
  const nextLevel = LEVEL_THRESHOLDS.find((t) => t.level === current.level + 1);
  return {
    ...current,
    nextXp: nextLevel?.xp ?? null,
    progressToNext: nextLevel
      ? Math.min(100, Math.round(((xp - current.xp) / (nextLevel.xp - current.xp)) * 100))
      : 100,
  };
}

// ── Router ───────────────────────────────────────────────────────────────────

export const knowledgeRouter = createRouter({
  // ── Categories ───────────────────────────────────────────────────────────

  categories: authedQuery.query(async () => {
    const db = getDb();
    return db.select().from(knowledgeCategories).orderBy(knowledgeCategories.order);
  }),

  createCategory: teacherOrAdminQuery
    .input(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().optional(),
        parentId: z.number().optional(),
        order: z.number().default(0),
      }),
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const [result] = await db.insert(knowledgeCategories).values(input);
      return { id: Number(result.insertId), success: true };
    }),

  // ── Atoms ────────────────────────────────────────────────────────────────

  atoms: authedQuery
    .input(
      z
        .object({
          categoryId: z.number().optional(),
          difficulty: z.enum(["easy", "medium", "hard"]).optional(),
        })
        .optional(),
    )
    .query(async ({ input }) => {
      const db = getDb();

      if (input?.categoryId) {
        return db
          .select()
          .from(knowledgeAtoms)
          .where(
            and(
              eq(knowledgeAtoms.categoryId, input.categoryId),
              eq(knowledgeAtoms.isPublished, true),
            ),
          )
          .orderBy(knowledgeAtoms.order);
      }

      return db
        .select()
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.isPublished, true))
        .orderBy(knowledgeAtoms.order);
    }),

  atomDetail: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [atom] = await db
        .select()
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.id, input.id));
      return atom;
    }),

  createAtom: teacherOrAdminQuery
    .input(
      z.object({
        categoryId: z.number(),
        title: z.string().min(1).max(255),
        content: z.string().min(1),
        promptTemplate: z.string().optional(),
        difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
        tags: z.array(z.string()).optional(),
        estimatedTime: z.number().default(15),
        order: z.number().default(0),
        prerequisites: z.array(z.number()).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const [result] = await db.insert(knowledgeAtoms).values({
        ...input,
        tags: input.tags || [],
        prerequisites: input.prerequisites || [],
        isPublished: true,
      });
      return { id: Number(result.insertId), success: true };
    }),

  // ── Teacher: update atom prerequisites + animation HTML ──────────────────

  updateAtomMeta: teacherOrAdminQuery
    .input(
      z.object({
        id: z.number(),
        prerequisites: z.array(z.number()).optional(),
        animationHtml: z.string().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const updates: Record<string, unknown> = {};
      if (input.prerequisites !== undefined) updates.prerequisites = input.prerequisites;
      if (input.animationHtml !== undefined) updates.animationHtml = input.animationHtml;
      if (Object.keys(updates).length > 0) {
        await db
          .update(knowledgeAtoms)
          .set(updates)
          .where(eq(knowledgeAtoms.id, input.id));
      }
      return { success: true };
    }),

  // ── Knowledge Graph ──────────────────────────────────────────────────────

  knowledgeGraph: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [allCategories, allAtoms, myRecords] = await Promise.all([
      db.select().from(knowledgeCategories).orderBy(knowledgeCategories.order),
      db
        .select()
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.isPublished, true))
        .orderBy(knowledgeAtoms.order),
      db
        .select()
        .from(studyRecords)
        .where(eq(studyRecords.studentId, ctx.user.id)),
    ]);

    // Build progress map
    const progressMap = new Map<number, { status: string; progress: number }>();
    for (const r of myRecords) {
      progressMap.set(r.atomId, { status: r.status, progress: r.progress ?? 0 });
    }

    // Build completed set for prerequisite checking
    const completedIds = new Set(
      myRecords.filter((r) => r.status === "completed").map((r) => r.atomId),
    );

    // Determine locked state for each atom
    const atomsWithState = allAtoms.map((atom) => {
      const prereqs = (atom.prerequisites as number[] | null) ?? [];
      const allPrereqsMet = prereqs.every((id) => completedIds.has(id));
      const prog = progressMap.get(atom.id);

      return {
        ...atom,
        progress: prog?.progress ?? 0,
        status: prog?.status ?? "not_started",
        isLocked: prereqs.length > 0 && !allPrereqsMet,
        prerequisites: prereqs,
      };
    });

    return {
      categories: allCategories,
      atoms: atomsWithState,
      edges: allAtoms
        .filter((a) => a.prerequisites)
        .flatMap((a) =>
          ((a.prerequisites as number[] | null) ?? []).map((fromId) => ({
            from: fromId,
            to: a.id,
          })),
        ),
    };
  }),

  // ── Student Progress ─────────────────────────────────────────────────────

  studentProgress: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [allAtoms, myRecords, userRecord] = await Promise.all([
      db
        .select({
          id: knowledgeAtoms.id,
          categoryId: knowledgeAtoms.categoryId,
          difficulty: knowledgeAtoms.difficulty,
          prerequisites: knowledgeAtoms.prerequisites,
        })
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.isPublished, true)),
      db
        .select()
        .from(studyRecords)
        .where(eq(studyRecords.studentId, ctx.user.id)),
      db.select({ xp: users.xp, level: users.level }).from(users).where(eq(users.id, ctx.user.id)),
    ]);

    const xp = userRecord[0]?.xp ?? 0;
    const levelInfo = getLevelFromXp(xp);

    // Progress map
    const progressMap = new Map<number, { status: string; progress: number }>();
    for (const r of myRecords) {
      progressMap.set(r.atomId, { status: r.status, progress: r.progress ?? 0 });
    }

    const completedIds = new Set(
      myRecords.filter((r) => r.status === "completed").map((r) => r.atomId),
    );
    const inProgressIds = new Set(
      myRecords.filter((r) => r.status === "in_progress").map((r) => r.atomId),
    );

    // Category progress — group atoms by top-level domain
    // 领域划分与知识图谱（KnowledgeGraph DOMAINS）及种子分类保持一致：
    // 基础知识 11-15 / 逆向工程 21-25 / 漏洞利用 31-37 / 安全防御 41-45 / 实战应用 51-54
    const domains = [
      { id: 1, name: "基础知识", range: [11, 15] as const },
      { id: 2, name: "逆向工程", range: [21, 25] as const },
      { id: 3, name: "漏洞利用", range: [31, 37] as const },
      { id: 4, name: "安全防御", range: [41, 45] as const },
      { id: 5, name: "实战应用", range: [51, 54] as const },
    ];
    const categoryProgress = domains.map((domain) => {
      const catAtoms = allAtoms.filter(
        (a) => a.categoryId >= domain.range[0] && a.categoryId <= domain.range[1],
      );
      const completed = catAtoms.filter((a) => completedIds.has(a.id)).length;
      return {
        categoryId: domain.id,
        name: domain.name,
        total: catAtoms.length,
        completed,
        percentage: catAtoms.length > 0 ? Math.round((completed / catAtoms.length) * 100) : 0,
      };
    });

    // Achievements
    const achievements: Array<{ id: string; title: string; earned: boolean; icon: string }> = [
      { id: "first_atom", title: "迈出第一步", earned: completedIds.size >= 1, icon: "🎓" },
      { id: "ten_atoms", title: "知识积累者", earned: completedIds.size >= 10, icon: "📚" },
      { id: "twenty_five", title: "学海无涯", earned: completedIds.size >= 25, icon: "🏆" },
      { id: "fifty", title: "半百达人", earned: completedIds.size >= 50, icon: "⭐" },
      { id: "all_easy", title: "入门通关", earned: allAtoms.filter((a) => a.difficulty === "easy").every((a) => completedIds.has(a.id)), icon: "🌱" },
      { id: "reverse", title: "逆向工程师", earned: categoryProgress.some((c) => c.percentage === 100 && c.name.includes("逆向")), icon: "🔧" },
      { id: "hundred", title: "百原子成就", earned: completedIds.size >= 100, icon: "💎" },
    ];

    return {
      xp,
      level: levelInfo,
      totalAtoms: allAtoms.length,
      completedCount: completedIds.size,
      inProgressCount: inProgressIds.size,
      lockedCount: allAtoms.filter((a) => {
        // 已完成/进行中的原子不计入“未解锁”，保证统计口径互斥
        if (completedIds.has(a.id) || inProgressIds.has(a.id)) return false;
        const prereqs = (a.prerequisites as number[] | null) ?? [];
        return prereqs.length > 0 && !prereqs.every((id) => completedIds.has(id));
      }).length,
      categoryProgress,
      achievements,
    };
  }),

  // ── Learning Path ────────────────────────────────────────────────────────

  learningPath: authedQuery
    .input(
      z
        .object({
          limit: z.number().min(1).max(20).default(8),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const limit = input?.limit ?? 8;

      const [allAtoms, myRecords] = await Promise.all([
        db
          .select()
          .from(knowledgeAtoms)
          .where(eq(knowledgeAtoms.isPublished, true))
          .orderBy(knowledgeAtoms.order),
        db
          .select()
          .from(studyRecords)
          .where(eq(studyRecords.studentId, ctx.user.id)),
      ]);

      const progressMap = new Map<number, { status: string }>();
      for (const r of myRecords) {
        progressMap.set(r.atomId, { status: r.status });
      }
      const completedIds = new Set(
        myRecords.filter((r) => r.status === "completed").map((r) => r.atomId),
      );

      // Find unlocked, non-completed atoms
      const available = allAtoms.filter((atom) => {
        if (completedIds.has(atom.id)) return false;
        const prog = progressMap.get(atom.id);
        if (prog?.status === "in_progress") return true; // still recommend in-progress
        const prereqs = (atom.prerequisites as number[] | null) ?? [];
        return prereqs.every((id) => completedIds.has(id));
      });

      // Sort: in-progress first, then by difficulty (easy → hard), then by order
      const sorted = available.sort((a, b) => {
        const aProg = progressMap.get(a.id);
        const bProg = progressMap.get(b.id);
        if (aProg?.status === "in_progress" && bProg?.status !== "in_progress") return -1;
        if (bProg?.status === "in_progress" && aProg?.status !== "in_progress") return 1;
        const diffOrder = { easy: 0, medium: 1, hard: 2 };
        const diffDiff = diffOrder[a.difficulty] - diffOrder[b.difficulty];
        if (diffDiff !== 0) return diffDiff;
        return (a.order ?? 0) - (b.order ?? 0);
      });

      return sorted.slice(0, limit).map((atom) => {
        const prereqs = (atom.prerequisites as number[] | null) ?? [];
        return {
          ...atom,
          prerequisites: prereqs,
          isInProgress: progressMap.get(atom.id)?.status === "in_progress",
        };
      });
    }),

  // ── Complete Atom (+ XP) ────────────────────────────────────────────────

  completeAtom: authedQuery
    .input(
      z.object({
        atomId: z.number(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();

      // Get atom details for XP calculation
      const [atom] = await db
        .select({ difficulty: knowledgeAtoms.difficulty })
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.id, input.atomId));
      if (!atom) return { success: false, error: "知识原子不存在" };

      // 仅当状态从“未完成”首次变为“完成”时才发放 XP，防止重复点击刷分
      const [existing] = await db
        .select()
        .from(studyRecords)
        .where(
          and(
            eq(studyRecords.studentId, ctx.user.id),
            eq(studyRecords.atomId, input.atomId),
          ),
        );
      const alreadyCompleted = existing?.status === "completed";

      // 原子 upsert：依赖 (student_id, atom_id) 唯一索引
      await db
        .insert(studyRecords)
        .values({
          studentId: ctx.user.id,
          atomId: input.atomId,
          status: "completed",
          progress: 100,
        })
        .onDuplicateKeyUpdate({ set: { status: "completed", progress: 100 } });

      // Award XP
      const xpGain = alreadyCompleted ? 0 : (XP_REWARDS[atom.difficulty as keyof typeof XP_REWARDS] ?? 20);

      // 原子累加 XP，避免并发更新丢失
      await db
        .update(users)
        .set({ xp: sql`${users.xp} + ${xpGain}` })
        .where(eq(users.id, ctx.user.id));

      const [userRecord] = await db
        .select({ xp: users.xp })
        .from(users)
        .where(eq(users.id, ctx.user.id));
      const newXp = userRecord?.xp ?? 0;
      const newLevel = getLevelFromXp(newXp);

      // Update user level
      await db
        .update(users)
        .set({ level: newLevel.level })
        .where(eq(users.id, ctx.user.id));

      // Check if category is now fully completed → bonus XP
      const [atomFull] = await db
        .select({ categoryId: knowledgeAtoms.categoryId })
        .from(knowledgeAtoms)
        .where(eq(knowledgeAtoms.id, input.atomId));
      const catId = atomFull?.categoryId;

      let categoryBonus = 0;
      if (catId && !alreadyCompleted) {
        const catAtoms = await db
          .select({ id: knowledgeAtoms.id })
          .from(knowledgeAtoms)
          .where(eq(knowledgeAtoms.categoryId, catId));
        const allCompleted = await db
          .select()
          .from(studyRecords)
          .where(
            and(
              eq(studyRecords.studentId, ctx.user.id),
              eq(studyRecords.status, "completed"),
              inArray(
                studyRecords.atomId,
                catAtoms.map((a) => a.id),
              ),
            ),
          );
        if (allCompleted.length === catAtoms.length && catAtoms.length > 0) {
          categoryBonus = 100;
          await db
            .update(users)
            .set({ xp: sql`${users.xp} + ${categoryBonus}` })
            .where(eq(users.id, ctx.user.id));
          const [afterBonus] = await db
            .select({ xp: users.xp })
            .from(users)
            .where(eq(users.id, ctx.user.id));
          const finalXp = afterBonus?.xp ?? newXp;
          const finalLevel = getLevelFromXp(finalXp);
          await db
            .update(users)
            .set({ level: finalLevel.level })
            .where(eq(users.id, ctx.user.id));
          return {
            success: true,
            xpGain,
            categoryBonus,
            newXp: finalXp,
            level: finalLevel,
          };
        }
      }

      return {
        success: true,
        xpGain,
        categoryBonus: 0,
        newXp,
        level: newLevel,
      };
    }),

  // ── Update Study Progress (existing) ────────────────────────────────────

  updateStudyProgress: authedQuery
    .input(
      z.object({
        atomId: z.number(),
        status: z.enum(["not_started", "in_progress", "completed"]),
        progress: z.number().min(0).max(100),
        notes: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      // 原子 upsert：依赖 (student_id, atom_id) 唯一索引，避免并发下查后插入产生重复行
      await db
        .insert(studyRecords)
        .values({
          studentId: ctx.user.id,
          atomId: input.atomId,
          status: input.status,
          progress: input.progress,
          notes: input.notes,
        })
        .onDuplicateKeyUpdate({
          set: {
            status: input.status,
            progress: input.progress,
            notes: input.notes,
          },
        });
      return { success: true };
    }),

  // ── My Study Records ────────────────────────────────────────────────────

  myStudyRecords: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db
      .select()
      .from(studyRecords)
      .where(eq(studyRecords.studentId, ctx.user.id))
      .orderBy(desc(studyRecords.updatedAt));
  }),

  // ── Study Packs ─────────────────────────────────────────────────────────

  studyPacks: authedQuery.query(async () => {
    const db = getDb();
    return db
      .select()
      .from(studyPacks)
      .where(eq(studyPacks.isPublished, true))
      .orderBy(desc(studyPacks.createdAt));
  }),

  createStudyPack: teacherOrAdminQuery
    .input(
      z.object({
        title: z.string().min(1).max(255),
        description: z.string().optional(),
        atomIds: z.array(z.number()),
        difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [result] = await db.insert(studyPacks).values({
        ...input,
        createdBy: ctx.user.id,
        isPublished: true,
      });
      return { id: Number(result.insertId), success: true };
    }),

  downloadStudyPack: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [pack] = await db
        .select()
        .from(studyPacks)
        .where(eq(studyPacks.id, input.id));
      if (!pack) return { success: false, error: "自学包不存在" };

      await db
        .update(studyPacks)
        .set({ downloadCount: (pack.downloadCount || 0) + 1 })
        .where(eq(studyPacks.id, input.id));

      return { success: true, pack };
    }),

  // ── Teacher: Student Atom Progress ───────────────────────────────────────

  teacher: createRouter({
    studentAtomProgress: teacherOrAdminQuery
      .input(z.object({ studentId: z.number() }))
      .query(async ({ input }) => {
        const db = getDb();
        const [allAtoms, allCategories, records] = await Promise.all([
          db.select().from(knowledgeAtoms).where(eq(knowledgeAtoms.isPublished, true)).orderBy(knowledgeAtoms.order),
          db.select().from(knowledgeCategories),
          db.select().from(studyRecords).where(eq(studyRecords.studentId, input.studentId)),
        ]);

        const recordMap = new Map<number, typeof records[0]>();
        for (const r of records) recordMap.set(r.atomId, r);

        const atomsWithProgress = allAtoms.map((atom) => {
          const record = recordMap.get(atom.id);
          return {
            ...atom,
            status: record?.status ?? "not_started",
            progress: record?.progress ?? 0,
            updatedAt: record?.updatedAt,
          };
        });

        const completed = atomsWithProgress.filter((a) => a.status === "completed").length;
        const inProgress = atomsWithProgress.filter((a) => a.status === "in_progress").length;
        const notStarted = atomsWithProgress.filter((a) => a.status === "not_started").length;

        return {
          studentId: input.studentId,
          totalAtoms: allAtoms.length,
          completed,
          inProgress,
          notStarted,
          completionRate: allAtoms.length > 0 ? Math.round((completed / allAtoms.length) * 100) : 0,
          atoms: atomsWithProgress,
          categories: allCategories,
        };
      }),

    markAtomCompleted: teacherOrAdminQuery
      .input(
        z.object({
          studentId: z.number(),
          atomId: z.number(),
        }),
      )
      .mutation(async ({ input }) => {
        const db = getDb();
        // 原子 upsert：依赖 (student_id, atom_id) 唯一索引
        await db
          .insert(studyRecords)
          .values({
            studentId: input.studentId,
            atomId: input.atomId,
            status: "completed",
            progress: 100,
          })
          .onDuplicateKeyUpdate({ set: { status: "completed", progress: 100 } });
        return { success: true };
      }),

    allStudentsProgress: teacherOrAdminQuery.query(async () => {
      const db = getDb();
      const [allStudents, allAtoms, allRecords] = await Promise.all([
        db.select({ id: users.id, name: users.name, unionId: users.unionId }).from(users).where(eq(users.role, "student")),
        db.select({ id: knowledgeAtoms.id, categoryId: knowledgeAtoms.categoryId }).from(knowledgeAtoms).where(eq(knowledgeAtoms.isPublished, true)),
        db.select().from(studyRecords),
      ]);

      const recordsByStudent = new Map<number, typeof allRecords>();
      for (const r of allRecords) {
        const list = recordsByStudent.get(r.studentId) ?? [];
        list.push(r);
        recordsByStudent.set(r.studentId, list);
      }

      const totalAtomCount = allAtoms.length;

      const studentsProgress = allStudents.map((student) => {
        const records = recordsByStudent.get(student.id) ?? [];
        const completed = records.filter((r) => r.status === "completed").length;
        const inProgress = records.filter((r) => r.status === "in_progress").length;
        return {
          studentId: student.id,
          name: student.name || student.unionId || `学生#${student.id}`,
          completed,
          inProgress,
          notStarted: totalAtomCount - completed - inProgress,
          completionRate: totalAtomCount > 0 ? Math.round((completed / totalAtomCount) * 100) : 0,
        };
      });

      return {
        totalStudents: allStudents.length,
        totalAtoms: totalAtomCount,
        students: studentsProgress.sort((a, b) => b.completionRate - a.completionRate),
      };
    }),
  }),
});
