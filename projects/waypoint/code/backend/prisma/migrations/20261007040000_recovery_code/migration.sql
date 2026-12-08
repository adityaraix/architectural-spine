-- Hand-written; additive only.
ALTER TABLE "users" ADD COLUMN "recovery_code_hash" TEXT;
ALTER TABLE "users" ADD COLUMN "recovery_code_created_at" TIMESTAMPTZ(6);
ALTER TABLE "users" ADD COLUMN "password_changed_at" TIMESTAMPTZ(6);
