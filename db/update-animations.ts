import "dotenv/config";
import { getDb } from "../api/queries/connection";
import { eq } from "drizzle-orm";
import { knowledgeAtoms } from "./schema";
import {
  sqlInjectionAnimation,
  xssAnimation,
  csrfAnimation,
  fileUploadAnimation,
  fuzzingAnimation,
  binaryVulnAnimation,
} from "./animations";

async function update() {
  const db = getDb();
  const updates = [
    { id: 1, html: sqlInjectionAnimation },
    { id: 2, html: xssAnimation },
    { id: 3, html: csrfAnimation },
    { id: 4, html: fileUploadAnimation },
    { id: 5, html: fuzzingAnimation },
    { id: 7, html: binaryVulnAnimation },
  ];

  for (const u of updates) {
    await db.update(knowledgeAtoms).set({ animationHtml: u.html }).where(eq(knowledgeAtoms.id, u.id));
    console.log(`✅ Updated knowledge atom ${u.id} with animation`);
  }
  console.log("\n🎉 All animations updated!");
  process.exit(0);
}

update().catch((err) => {
  console.error("❌ Update failed:", err);
  process.exit(1);
});
