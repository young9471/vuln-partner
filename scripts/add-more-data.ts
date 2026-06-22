import mysql from "mysql2/promise";

async function addMoreData() {
  const conn = await mysql.createConnection("mysql://root:demo123@localhost:3306/vuln_partner");

  console.log("=== 扩充演示数据 ===\n");

  // 1. 添加更多学生
  const newStudents = [
    ["demo-s7", "林浩然", "linhr@vuln.edu.cn", "student", "S2024007", "网安2班"],
    ["demo-s8", "黄子豪", "huangzh@vuln.edu.cn", "student", "S2024008", "网安2班"],
    ["demo-s9", "吴思琪", "wusq@vuln.edu.cn", "student", "S2024009", "网安2班"],
    ["demo-s10", "郑宇航", "zhengyh@vuln.edu.cn", "student", "S2024010", "网安2班"],
    ["demo-s11", "马晓峰", "maxf@vuln.edu.cn", "student", "S2024011", "网安1班"],
    ["demo-s12", "杨思涵", "yangsh@vuln.edu.cn", "student", "S2024012", "网安1班"],
    ["demo-s13", "徐子轩", "xuzx@vuln.edu.cn", "student", "S2024013", "网安1班"],
    ["demo-s14", "何雨萱", "heyx@vuln.edu.cn", "student", "S2024014", "网安1班"],
    ["demo-s15", "罗天宇", "luoty@vuln.edu.cn", "student", "S2024015", "网安2班"],
    ["demo-s16", "谢思远", "xiesy@vuln.edu.cn", "student", "S2024016", "网安2班"],
    ["demo-s17", "韩宇航", "hanyh@vuln.edu.cn", "student", "S2024017", "网安1班"],
    ["demo-s18", "唐子涵", "tangzh@vuln.edu.cn", "student", "S2024018", "网安1班"],
    ["demo-s19", "冯雨桐", "fengyt@vuln.edu.cn", "student", "S2024019", "网安2班"],
    ["demo-s20", "董浩然", "donghr@vuln.edu.cn", "student", "S2024020", "网安2班"],
    ["demo-s21", "萧子墨", "xiaozm@vuln.edu.cn", "student", "S2024021", "网安1班"],
    ["demo-s22", "程思语", "chengsy@vuln.edu.cn", "student", "S2024022", "网安1班"],
    ["demo-s23", "曹宇航", "caoyh@vuln.edu.cn", "student", "S2024023", "网安2班"],
    ["demo-s24", "袁子轩", "yuanzx@vuln.edu.cn", "student", "S2024024", "网安2班"],
    ["demo-s25", "邓雨萱", "dengyx@vuln.edu.cn", "student", "S2024025", "网安1班"],
    ["demo-s26", "许浩然", "xuhr@vuln.edu.cn", "student", "S2024026", "网安1班"],
    ["demo-s27", "傅思涵", "fush@vuln.edu.cn", "student", "S2024027", "网安2班"],
    ["demo-s28", "沈子杰", "shenzj@vuln.edu.cn", "student", "S2024028", "网安2班"],
    ["demo-s29", "曾子萱", "zengzx@vuln.edu.cn", "student", "S2024029", "网安1班"],
    ["demo-s30", "彭雨泽", "pengyz@vuln.edu.cn", "student", "S2024030", "网安1班"],
  ];

  let addedStudents = 0;
  for (const s of newStudents) {
    try {
      await conn.execute(
        "INSERT INTO users (unionId, name, email, role, student_id, class_name, createdAt, updatedAt, lastSignInAt) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), NOW())",
        s
      );
      addedStudents++;
    } catch {
      // skip duplicates
    }
  }
  console.log(`✅ 添加 ${addedStudents} 名新学生`);

  // 2. 获取所有学生
  const [allStudents] = await conn.execute("SELECT id, name FROM users WHERE role='student'");
  console.log(`📊 学生总数: ${allStudents.length}\n`);

  // 3. 添加评估记录
  let assessCount = 0;
  for (const student of allStudents) {
    const numAssessments = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < numAssessments; i++) {
      const qa = 50 + Math.floor(Math.random() * 50);
      const ec = 50 + Math.floor(Math.random() * 50);
      const oa = 50 + Math.floor(Math.random() * 50);
      const da = 50 + Math.floor(Math.random() * 50);
      const kd = Math.floor(Math.random() * 30);
      const ai = 70 + Math.floor(Math.random() * 30);
      const overall = Math.round(qa * 0.2 + ec * 0.2 + oa * 0.2 + da * 0.2 + (100 - kd) * 0.1 + ai * 0.1);

      try {
        await conn.execute(
          "INSERT INTO assessment_records (student_id, questioning_ability, error_correction, operation_ability, design_ability, knowledge_decay, academic_integrity, overall_score, evaluated_by, details, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())",
          [student.id, qa, ec, oa, da, kd, ai, overall, 2, JSON.stringify({ note: `第${i + 1}次评估` })]
        );
        assessCount++;
      } catch {
        // skip
      }
    }
  }
  console.log(`✅ 添加 ${assessCount} 条评估记录`);

  // 4. 添加诚信检测
  let integrityCount = 0;
  const types = ["digital_similarity", "process_trace", "pattern_analysis"];
  const riskLevels = ["low", "low", "low", "medium", "medium", "high"];

  for (const student of allStudents) {
    const numChecks = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < numChecks; i++) {
      const checkType = types[Math.floor(Math.random() * types.length)];
      const similarity = Math.random() * 0.8;
      const risk = riskLevels[Math.floor(Math.random() * riskLevels.length)];
      const flagged = risk === "high" || (risk === "medium" && Math.random() > 0.5);

      try {
        await conn.execute(
          "INSERT INTO integrity_checks (student_id, check_type, similarity_score, risk_level, is_flagged, reviewed_by, details, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())",
          [student.id, checkType, similarity, risk, flagged ? 1 : 0, 2, JSON.stringify({})]
        );
        integrityCount++;
      } catch {
        // skip
      }
    }
  }
  console.log(`✅ 添加 ${integrityCount} 条诚信检测记录`);

  // 5. 添加漏洞记录
  let vulnCount = 0;
  const vulnTypes = ["栈溢出", "堆溢出", "格式化字符串", "整数溢出", "Use-After-Free", "Double-Free", "竞态条件", "空指针解引用", "越界读取", "类型混淆", "DLL劫持", "API Hook", "代码注入"];
  const severities = ["low", "medium", "medium", "high", "high", "critical"];
  const statuses = ["confirmed", "pending", "confirmed", "confirmed", "rejected"];

  for (const student of allStudents.slice(0, 25)) {
    const numVulns = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numVulns; i++) {
      const type = vulnTypes[Math.floor(Math.random() * vulnTypes.length)];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const score = 50 + Math.floor(Math.random() * 50);

      try {
        await conn.execute(
          "INSERT INTO vuln_discoveries (student_id, title, vuln_type, severity, description, exploit_code, status, score, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
          [student.id, `${type}漏洞发现`, type, severity, `在测试系统中发现${type}漏洞`, "<pre>exploit code</pre>", status, score]
        );
        vulnCount++;
      } catch {
        // skip
      }
    }
  }
  console.log(`✅ 添加 ${vulnCount} 条漏洞记录`);

  // 6. 最终统计
  const [finalStats] = await conn.execute("SELECT COUNT(*) as cnt FROM users WHERE role='student'");
  const [finalAssess] = await conn.execute("SELECT COUNT(*) as cnt FROM assessment_records");
  const [finalIntegrity] = await conn.execute("SELECT COUNT(*) as cnt FROM integrity_checks");
  const [finalVulns] = await conn.execute("SELECT COUNT(*) as cnt FROM vuln_discoveries");

  console.log("\n=== 最终数据统计 ===");
  console.log(`学生总数: ${finalStats[0].cnt}`);
  console.log(`评估记录: ${finalAssess[0].cnt}`);
  console.log(`诚信检测: ${finalIntegrity[0].cnt}`);
  console.log(`漏洞记录: ${finalVulns[0].cnt}`);

  await conn.end();
}

addMoreData().catch((e) => {
  console.error("错误:", e);
  process.exit(1);
});
