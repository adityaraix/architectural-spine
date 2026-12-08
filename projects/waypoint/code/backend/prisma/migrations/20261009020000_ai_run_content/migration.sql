-- The exact prompt and reply of an AI call, kept only for people who turn on "keep a copy to compare".
-- One row per AI run; it goes when the run or the account goes.
CREATE TABLE "ai_run_content" (
    "run_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "system" TEXT NOT NULL,
    "exchanges" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_run_content_pkey" PRIMARY KEY ("run_id")
);
CREATE INDEX "ai_run_content_user_created_idx" ON "ai_run_content"("user_id", "created_at");
ALTER TABLE "ai_run_content" ADD CONSTRAINT "ai_run_content_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "ai_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_run_content" ADD CONSTRAINT "ai_run_content_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
