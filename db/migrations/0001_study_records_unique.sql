-- 0001_study_records_unique.sql
-- 修复 study_records 表重复记录问题：
-- 1) 清理每个 (student_id, atom_id) 组合的历史重复行（优先保留 completed，其次高 progress、最新 id）
-- 2) 添加唯一索引，配合后端原子 upsert（INSERT ... ON DUPLICATE KEY UPDATE）杜绝并发重复插入

DELETE sr FROM study_records sr
LEFT JOIN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (
      PARTITION BY student_id, atom_id
      ORDER BY FIELD(status, 'completed', 'in_progress', 'not_started'), progress DESC, id DESC
    ) AS rn
    FROM study_records
  ) t WHERE rn = 1
) k ON sr.id = k.id
WHERE k.id IS NULL;

ALTER TABLE study_records ADD UNIQUE KEY uniq_study_student_atom (student_id, atom_id);
