-- 0002_digital_chats_session_type_normalize.sql
-- 背景：digital_chats.session_type 的 schema 枚举为六个数字人角色
--   (pre_actor / virtual_classmate / layered_mentor / defense_judge /
--    question_assistant / range_officer)
-- 早期种子数据写入了 qa / flip_case / assignment / case_study 四个旧值，
-- 这些会话在前端按角色过滤（sessionType === role.id）时不可见。
-- 本迁移按语义映射到最接近的合法角色，与 db/seed.ts 的修正保持一致。
-- 已于 2026-07-17 在 vuln-mysql 容器执行并验证（15 行受影响）。

UPDATE digital_chats SET session_type = 'question_assistant' WHERE session_type = 'qa';
UPDATE digital_chats SET session_type = 'defense_judge'      WHERE session_type = 'flip_case';
UPDATE digital_chats SET session_type = 'layered_mentor'     WHERE session_type IN ('assignment', 'case_study');
