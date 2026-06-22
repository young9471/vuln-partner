import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { setCookie } from "hono/cookie";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { createOAuthCallbackHandler } from "./kimi/auth";
import { signSessionToken } from "./kimi/session";
import { getSessionCookieOptions } from "./lib/cookies";
import { Paths, Session } from "@contracts/constants";

const app = new Hono<{ Bindings: HttpBindings }>();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));
app.get(Paths.oauthCallback, createOAuthCallbackHandler());

// ── Demo login (dev only) ──────────────────────────────────────
// Allows switching between pre-seeded demo accounts without Kimi OAuth.
// Usage: POST /api/demo-login  { "unionId": "demo-teacher" }
//
// Available demo accounts (see db/seed.ts):
//   demo-admin    → 张管理 (管理员)
//   demo-teacher  → 李教授 (教师)
//   demo-s1       → 王小明 (学生)
//   demo-s2       → 赵思远 (学生，优秀)
//   demo-s3       → 陈雨桐 (学生)
//   demo-s4       → 刘子轩 (学生)
//   demo-s5       → 孙悦琪 (学生)
//   demo-s6       → 周天宇 (学生，优秀)
if (!env.isProduction) {
  app.post("/api/demo-login", async (c) => {
    const body = await c.req.json<{ unionId?: string }>();
    const unionId = body?.unionId;
    if (!unionId) {
      return c.json({ error: "unionId is required" }, 400);
    }

    const token = await signSessionToken({ unionId, clientId: "demo" });
    const cookieOpts = getSessionCookieOptions(c.req.raw.headers);
    setCookie(c, Session.cookieName, token, {
      ...cookieOpts,
      maxAge: Session.maxAgeMs / 1000,
    });

    return c.json({ success: true, unionId });
  });
}

app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});
app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
