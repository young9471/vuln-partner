-- 0003_fix_animation_atom_mismatch.sql
-- 背景：动画演示挂错原子。
--  1) db/seed.ts 的 animationMap 按旧ID假设挂接：SQL注入/XSS/CSRF/文件上传/Fuzzing/二进制
--     六个 Web 漏洞动画挂到了 atom 1-7（CPU架构/内存层次/x86/寻址/汇编/栈操作）。
--     当前知识树没有 Web 漏洞类原子，这些动画无归属，全部解挂。
--  2) scripts/seed-prerequisites.ts 两处张冠李戴：
--     atom54（任意地址写）挂的是"整数溢出演示"，应属 atom55（整数溢出类型）；
--     atom55（整数溢出类型）挂的是"ROP链构造演示"，应属 atom61（ROP链构造）。
-- 已于 2026-07-17 在 vuln-mysql 容器执行并验证。

-- 解挂 6 个 Web 漏洞动画 + atom54 上的错挂动画
UPDATE knowledge_atoms SET animation_html = NULL WHERE id IN (1, 2, 3, 4, 5, 7, 54);

-- 整数溢出演示 → atom55（整数溢出类型）
UPDATE knowledge_atoms SET animation_html = (
  SELECT x.html FROM (SELECT animation_html AS html FROM knowledge_atoms WHERE id = 54) x
) WHERE id = 55;

-- ROP链构造演示 → atom61（ROP链构造）
UPDATE knowledge_atoms SET animation_html = (
  SELECT x.html FROM (SELECT animation_html AS html FROM knowledge_atoms WHERE id = 55) x
) WHERE id = 61;
