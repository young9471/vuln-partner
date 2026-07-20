import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  bigint,
  json,
  boolean,
  float,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

// ==================== 用户表 ====================
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin", "teacher", "student"]).default("student").notNull(),
  studentId: varchar("student_id", { length: 64 }),
  className: varchar("class_name", { length: 100 }),
  xp: int("xp").default(0),
  level: int("level").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ==================== 学情分析模块 ====================

// 漏洞发现记录
export const vulnDiscoveries = mysqlTable("vuln_discoveries", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  cveId: varchar("cve_id", { length: 50 }),
  vulnType: varchar("vuln_type", { length: 100 }).notNull(),
  severity: mysqlEnum("severity", ["critical", "high", "medium", "low", "info"]).default("medium").notNull(),
  description: text("description").notNull(),
  exploitCode: text("exploit_code"),
  proofOfConcept: text("proof_of_concept"),
  status: mysqlEnum("status", ["submitted", "reviewing", "confirmed", "rejected"]).default("submitted").notNull(),
  score: int("score").default(0),
  teacherComment: text("teacher_comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_vuln_student").on(table.studentId),
]);

// 提示词交互日志
export const promptLogs = mysqlTable("prompt_logs", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  vulnDiscoveryId: bigint("vuln_discovery_id", { mode: "number", unsigned: true }),
  modelName: varchar("model_name", { length: 50 }).default("unknown").notNull(),
  promptContent: text("prompt_content").notNull(),
  responseContent: text("response_content"),
  tokensUsed: int("tokens_used").default(0),
  isSuccess: boolean("is_success").default(false),
  errorMessage: text("error_message"),
  responseTime: int("response_time"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("idx_prompt_student").on(table.studentId),
  index("idx_prompt_vuln").on(table.vulnDiscoveryId),
]);

// 学习力评估
export const learningAssessments = mysqlTable("learning_assessments", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull().unique(),
  vulnCount: int("vuln_count").default(0),
  avgExploitCompleteness: float("avg_exploit_completeness").default(0),
  avgPromptQuality: float("avg_prompt_quality").default(0),
  learningSpeed: float("learning_speed").default(0),
  overallScore: int("overall_score").default(0),
  level: mysqlEnum("level", ["beginner", "intermediate", "advanced", "expert"]).default("beginner").notNull(),
  assessmentData: json("assessment_data"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

// ==================== 知识原子模块 ====================

// 知识分类
export const knowledgeCategories = mysqlTable("knowledge_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  parentId: bigint("parent_id", { mode: "number", unsigned: true }),
  order: int("order").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// 知识原子
export const knowledgeAtoms = mysqlTable("knowledge_atoms", {
  id: serial("id").primaryKey(),
  categoryId: bigint("category_id", { mode: "number", unsigned: true }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  promptTemplate: text("prompt_template"),
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  tags: json("tags"),
  estimatedTime: int("estimated_time").default(15),
  order: int("order").default(0),
  isPublished: boolean("is_published").default(true),
  prerequisites: json("prerequisites"),
  animationHtml: text("animation_html"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_atom_category").on(table.categoryId),
]);

// 自学包
export const studyPacks = mysqlTable("study_packs", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  atomIds: json("atom_ids").notNull(),
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  isPublished: boolean("is_published").default(false),
  downloadCount: int("download_count").default(0),
  createdBy: bigint("created_by", { mode: "number", unsigned: true }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

// 学生学习记录
export const studyRecords = mysqlTable("study_records", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  atomId: bigint("atom_id", { mode: "number", unsigned: true }).notNull(),
  status: mysqlEnum("status", ["not_started", "in_progress", "completed"]).default("not_started").notNull(),
  progress: int("progress").default(0),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_study_student").on(table.studentId),
  // 每个学生对每个知识原子仅一条记录，防止并发插入产生重复行
  uniqueIndex("uniq_study_student_atom").on(table.studentId, table.atomId),
]);

// ==================== 数字学员模块 ====================

// 课堂资料
export const classroomMaterials = mysqlTable("classroom_materials", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["ppt", "audio", "video", "document", "code"]).notNull(),
  content: text("content"),
  fileUrl: text("file_url"),
  fileSize: int("file_size"),
  parsedContent: text("parsed_content"),
  createdBy: bigint("created_by", { mode: "number", unsigned: true }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// 数字学员会话
export const digitalChats = mysqlTable("digital_chats", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  sessionType: mysqlEnum("session_type", ["pre_actor", "virtual_classmate", "layered_mentor", "defense_judge", "question_assistant", "range_officer"]).default("pre_actor").notNull(),
  materialId: bigint("material_id", { mode: "number", unsigned: true }),
  title: varchar("title", { length: 255 }),
  messages: json("messages").notNull(),
  context: json("context"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => [
  index("idx_chat_student").on(table.studentId),
]);

// 作业生成记录
export const assignmentRecords = mysqlTable("assignment_records", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  atomIds: json("atom_ids").notNull(),
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  questions: json("questions").notNull(),
  answers: json("answers"),
  studentAnswers: json("student_answers"),
  score: int("score"),
  status: mysqlEnum("status", ["generated", "assigned", "submitted", "graded"]).default("generated").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

// ==================== 考核评估模块 ====================

// 六维评估记录
export const assessmentRecords = mysqlTable("assessment_records", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  assignmentId: bigint("assignment_id", { mode: "number", unsigned: true }),
  // 六维评估
  questioningAbility: int("questioning_ability").default(0),
  errorCorrection: int("error_correction").default(0),
  operationAbility: int("operation_ability").default(0),
  designAbility: int("design_ability").default(0),
  knowledgeDecay: int("knowledge_decay").default(0),
  academicIntegrity: int("academic_integrity").default(100),
  overallScore: int("overall_score").default(0),
  details: json("details"),
  evaluatedBy: bigint("evaluated_by", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("idx_assess_student").on(table.studentId),
]);

// 学术诚信检测
export const integrityChecks = mysqlTable("integrity_checks", {
  id: serial("id").primaryKey(),
  studentId: bigint("student_id", { mode: "number", unsigned: true }).notNull(),
  checkType: mysqlEnum("check_type", ["digital_similarity", "process_trace", "pattern_analysis"]).notNull(),
  targetId: bigint("target_id", { mode: "number", unsigned: true }),
  similarityScore: float("similarity_score").default(0),
  details: json("details"),
  riskLevel: mysqlEnum("risk_level", ["low", "medium", "high", "critical"]).default("low").notNull(),
  isFlagged: boolean("is_flagged").default(false),
  reviewedBy: bigint("reviewed_by", { mode: "number", unsigned: true }),
  reviewNote: text("review_note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [
  index("idx_integrity_student").on(table.studentId),
]);

// 系统配置
export const systemConfigs = mysqlTable("system_configs", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  description: text("description"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});
