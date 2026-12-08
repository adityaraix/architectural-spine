-- Hand-written; additive only (see 20260928010000_flexible_spaces).

CREATE TYPE "LlmProviderKind" AS ENUM ('mock', 'openai_compatible', 'anthropic', 'gemini');
CREATE TYPE "AiRunStatus" AS ENUM ('ok', 'failed');

CREATE TABLE "llm_providers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "LlmProviderKind" NOT NULL,
    "label" TEXT NOT NULL,
    "base_url" TEXT,
    "model" TEXT NOT NULL,
    "encrypted_key" TEXT,
    "key_hint" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "llm_providers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "task" TEXT NOT NULL,
    "prompt_version" INTEGER NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "AiRunStatus" NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "tokens_in" INTEGER,
    "tokens_out" INTEGER,
    "latency_ms" INTEGER NOT NULL,
    "error" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "llm_providers_user_idx" ON "llm_providers"("user_id", "enabled", "priority");
CREATE INDEX "ai_runs_user_created_idx" ON "ai_runs"("user_id", "created_at");

ALTER TABLE "llm_providers" ADD CONSTRAINT "llm_providers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_runs" ADD CONSTRAINT "ai_runs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
