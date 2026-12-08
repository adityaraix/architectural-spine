-- Saved AI answers, per person. A repeat request for the same help on unchanged
-- material is answered from here instead of calling the provider again.
CREATE TABLE "ai_cache" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "task" TEXT NOT NULL,
    "cache_key" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_cache_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ai_cache_user_key_idx" ON "ai_cache"("user_id", "cache_key");
CREATE INDEX "ai_cache_user_used_idx" ON "ai_cache"("user_id", "last_used_at");
ALTER TABLE "ai_cache" ADD CONSTRAINT "ai_cache_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
