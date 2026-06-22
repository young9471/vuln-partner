import { authRouter } from "./auth-router";
import { learningRouter } from "./learning-router";
import { knowledgeRouter } from "./knowledge-router";
import { digitalRouter } from "./digital-router";
import { assessmentRouter } from "./assessment-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  learning: learningRouter,
  knowledge: knowledgeRouter,
  digital: digitalRouter,
  assessment: assessmentRouter,
});

export type AppRouter = typeof appRouter;
