-- Full-text search columns. Hand-written because Prisma's schema DSL can't
-- declare a GENERATED ALWAYS AS tsvector column -- see the "search" fields
-- marked Unsupported("tsvector") in schema.prisma, which document these
-- columns without Prisma trying to manage them.
--
-- Weighted so a match in the title (A) ranks above a match in the body (B/C).

ALTER TABLE "concepts" ADD COLUMN "search" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("summary", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("body_md", '')), 'C')
  ) STORED;
CREATE INDEX "concepts_search_idx" ON "concepts" USING GIN ("search");

ALTER TABLE "notes" ADD COLUMN "search" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("body_md", '')), 'B')
  ) STORED;
CREATE INDEX "notes_search_idx" ON "notes" USING GIN ("search");

ALTER TABLE "resources" ADD COLUMN "search" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("summary", '')), 'B')
  ) STORED;
CREATE INDEX "resources_search_idx" ON "resources" USING GIN ("search");

ALTER TABLE "projects" ADD COLUMN "search" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("description", '')), 'B')
  ) STORED;
CREATE INDEX "projects_search_idx" ON "projects" USING GIN ("search");

ALTER TABLE "creations" ADD COLUMN "search" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("description_md", '')), 'B')
  ) STORED;
CREATE INDEX "creations_search_idx" ON "creations" USING GIN ("search");
