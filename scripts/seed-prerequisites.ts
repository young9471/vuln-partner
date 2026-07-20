import mysql from "mysql2/promise";
import { stepAnimations } from "../db/step-animations";

// ────────────────────────────────────────────────────────────
// Seed script: prerequisite relationships + HTML animations
// Database: mysql://root:demo123@localhost:3306/vuln_partner
// Run: npx tsx scripts/seed-prerequisites.ts
// ────────────────────────────────────────────────────────────

const DB_URL = "mysql://root:demo123@localhost:3306/vuln_partner";

// ── Prerequisite chains ──
// Each entry: [atom_id, [prerequisite_ids]]
// NOTE: Atoms NOT listed here have NO prerequisites (free entry points)
// Design: only CORE conceptual dependencies are kept, everything else is free
const prerequisites: [number, number[]][] = [
  // ── Domain 1: 基础知识 ──
  // Only CPU→Assembly as a core chain
  [5, [1]], [6, [5]],
  // OS→Memory management
  [11, [10]], [12, [11]],
  // Compiler→Executable format
  [17, [14]], [18, [14]],

  // ── Domain 2: 逆向技术 ──
  // Static→Dynamic→Unpacking core chain
  [26, [21]], [31, [26]],
  // Anti-debug builds on dynamic
  [36, [26]],
  // Injection builds on OS + dynamic
  [40, [10, 26]],

  // ── Domain 3: 漏洞分析 ──
  // Stack overflow→Exploitation core chain
  [55, [45]], [56, [55]],
  // Heap overflow→UAF
  [51, [49]],
  // Shellcode builds on exploitation
  [63, [55]],
  // Protection bypass builds on UAF
  [59, [51]],

  // ── Domain 4: 安全防御 ──
  // Stack protection builds on overflow knowledge
  [71, [45]], [72, [71]],
  // Heap protection builds on heap overflow
  [75, [49]],
  // Secure coding builds on vuln knowledge
  [68, [45]],

  // ── Domain 5: 实战应用 ──
  // CTF builds on exploit + RE
  [82, [55, 21]],
  // Tool dev builds on vuln + defense
  [89, [68, 88]],
  // Malware builds on RE + injection
  [91, [21, 40]],
];

// ────────────────────────────────────────────────────────────
// Step Animations
// 动画内容统一由 db/step-animations 维护（分步 JSON 格式）；
// 本脚本只负责把 index.ts 汇总的内容同步进库。
// ────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────
// Main
// ────────────────────────────────────────────────────────────

async function main() {
  console.log("🔌 Connecting to database...");
  const conn = await mysql.createConnection(DB_URL);
  console.log("✅ Connected to vuln_partner\n");

  // ── Part 1: Prerequisites ──
  console.log("═══ Part 1: Setting prerequisite relationships ═══");
  let prereqOk = 0;
  let prereqSkip = 0;
  let prereqFail = 0;

  for (const [atomId, prereqIds] of prerequisites) {
    try {
      // Check if atom exists
      const [rows] = await conn.execute(
        "SELECT id FROM knowledge_atoms WHERE id = ?",
        [atomId]
      );
      if ((rows as Array<{ id: number }>).length === 0) {
        console.log(`  ⚠ Atom ${atomId} not found, skipping`);
        prereqSkip++;
        continue;
      }

      // Set prerequisites as JSON array
      await conn.execute(
        "UPDATE knowledge_atoms SET prerequisites = ? WHERE id = ?",
        [JSON.stringify(prereqIds), atomId]
      );
      prereqOk++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ Atom ${atomId} prerequisites failed: ${msg}`);
      prereqFail++;
    }
  }

  console.log(`\n  Prerequisites: ✅ ${prereqOk} set, ⚠ ${prereqSkip} skipped, ✗ ${prereqFail} failed\n`);

  // ── Part 2: Step Animations ──
  console.log("═══ Part 2: Seeding step animations ═══");
  let animOk = 0;
  let animSkip = 0;
  let animFail = 0;

  for (const [atomIdStr, html] of Object.entries(stepAnimations)) {
    const atomId = Number(atomIdStr);
    try {
      // Check if atom exists
      const [rows] = await conn.execute(
        "SELECT id FROM knowledge_atoms WHERE id = ?",
        [atomId]
      );
      if ((rows as Array<{ id: number }>).length === 0) {
        console.log(`  ⚠ Atom ${atomId} not found, skipping animation`);
        animSkip++;
        continue;
      }

      await conn.execute(
        "UPDATE knowledge_atoms SET animation_html = ? WHERE id = ?",
        [html, atomId]
      );
      console.log(`  ✅ Atom ${atomId}: animation seeded (${html.length} chars)`);
      animOk++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ Atom ${atomId} animation failed: ${msg}`);
      animFail++;
    }
  }

  console.log(`\n  Animations: ✅ ${animOk} seeded, ⚠ ${animSkip} skipped, ✗ ${animFail} failed`);

  // ── Summary ──
  console.log("\n═══════════════════════════════════════");
  console.log("📊 Summary:");
  console.log(`   Prerequisites: ${prereqOk}/${prerequisites.length} relationships set`);
  console.log(`   Animations:    ${animOk}/${Object.keys(stepAnimations).length} step animations seeded`);
  console.log("═══════════════════════════════════════\n");

  await conn.end();
  console.log("🏁 Done!");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
