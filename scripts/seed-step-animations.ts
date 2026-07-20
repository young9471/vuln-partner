/* 把 db/step-animations 的分步动画写入 knowledge_atoms.animation_html
 * 用法：node --loader tsx scripts/seed-step-animations.ts（或 npm 脚本调用）
 * 幂等：按 atom_id 覆盖 animation_html，可反复执行。
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { getDb } from "../api/queries/connection";
import { knowledgeAtoms } from "../db/schema";
import { stepAnimations } from "../db/step-animations";

async function main() {
  const db = getDb();
  const ids = Object.keys(stepAnimations).map(Number);
  console.log(`🎬 Seeding step animations for ${ids.length} atoms...`);
  let ok = 0;
  for (const id of ids) {
    const [existing] = await db
      .select({ id: knowledgeAtoms.id, title: knowledgeAtoms.title })
      .from(knowledgeAtoms)
      .where(eq(knowledgeAtoms.id, id));
    if (!existing) {
      console.warn(`  ⚠ atom ${id} 不存在，跳过`);
      continue;
    }
    await db
      .update(knowledgeAtoms)
      .set({ animationHtml: stepAnimations[id] })
      .where(eq(knowledgeAtoms.id, id));
    console.log(`  ✅ atom ${id}（${existing.title}）`);
    ok++;
  }
  console.log(`Done: ${ok}/${ids.length}`);
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop()!.replace(/\.ts$/, ".ts"));
if (isDirectRun) {
  main()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

export { main as seedStepAnimations };
