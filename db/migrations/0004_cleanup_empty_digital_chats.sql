-- 0004_cleanup_empty_digital_chats.sql
-- 背景：DigitalPage 旧逻辑在每次进入角色时无条件自动新建会话，
-- 导致大量 0 消息的空会话堆积（demo-teacher 单账号 22 个）。
-- 前端已修复为"优先复用最近会话，没有才新建"。
-- 本迁移清理历史堆积的空会话（0 条消息，无用户内容损失）。
-- 已于 2026-07-17 在 vuln-mysql 容器执行（删除 55 行）。

DELETE FROM digital_chats WHERE JSON_LENGTH(messages) = 0;
