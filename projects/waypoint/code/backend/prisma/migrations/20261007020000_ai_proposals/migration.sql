-- Hand-written; additive only.

CREATE TYPE "ProposalStatus" AS ENUM ('pending', 'applied', 'rejected', 'undone');

CREATE TABLE "ai_proposals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "task" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'pending',
    "input" JSONB NOT NULL DEFAULT '{}',
    "payload" JSONB NOT NULL,
    "applied_ids" JSONB NOT NULL DEFAULT '{}',
    "provider" TEXT,
    "model" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),
    CONSTRAINT "ai_proposals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ai_proposals_user_space_idx" ON "ai_proposals"("user_id", "space_id", "status", "created_at");

ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_proposals" ADD CONSTRAINT "ai_proposals_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
