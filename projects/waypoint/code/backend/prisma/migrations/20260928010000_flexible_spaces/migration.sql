-- Hand-trimmed: `prisma migrate diff` also proposed dropping the search GIN
-- indexes and altering the generated tsvector columns' "default", because
-- Prisma's introspection doesn't fully understand GENERATED ALWAYS AS
-- columns declared as Unsupported("tsvector"). That part was discarded --
-- only the three real changes below are applied.

-- AlterTable
ALTER TABLE "creations" ADD COLUMN "metadata" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "practice_sessions" ADD COLUMN "metadata" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "spaces" ALTER COLUMN "domain_key" SET DEFAULT 'general';
