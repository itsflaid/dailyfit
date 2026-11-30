-- Database yang dibuat sebelum index ini ada di schema.prisma belum memilikinya.
-- Di database baru semua perintah di bawah tidak mengubah apa pun.
-- Bila gagal karena baris ganda, bersihkan dulu dengan prisma/sql/2026-11-perf-indexes.sql.
CREATE INDEX IF NOT EXISTS "exercises_userId_createdAt_idx" ON "exercises"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "plans_userId_createdAt_idx" ON "plans"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "plan_items_planId_order_idx" ON "plan_items"("planId", "order");
CREATE INDEX IF NOT EXISTS "plan_items_exerciseId_idx" ON "plan_items"("exerciseId");
CREATE UNIQUE INDEX IF NOT EXISTS "daily_log_items_dailyLogId_exerciseId_key" ON "daily_log_items"("dailyLogId", "exerciseId");
DROP INDEX IF EXISTS "daily_log_items_dailyLogId_idx";
