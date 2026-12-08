-- CreateEnum
CREATE TYPE "Theme" AS ENUM ('system', 'light', 'dark');

-- CreateEnum
CREATE TYPE "ConceptKind" AS ENUM ('area', 'concept', 'skill', 'technique', 'tool');

-- CreateEnum
CREATE TYPE "ConceptStatus" AS ENUM ('new', 'exploring', 'practicing', 'comfortable');

-- CreateEnum
CREATE TYPE "ConceptSource" AS ENUM ('user', 'pack', 'ai');

-- CreateEnum
CREATE TYPE "Feeling" AS ENUM ('easy', 'ok', 'hard');

-- CreateEnum
CREATE TYPE "ConceptLinkType" AS ENUM ('builds_on', 'part_of', 'related_to');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('active', 'paused', 'archived');

-- CreateEnum
CREATE TYPE "InboxStatus" AS ENUM ('open', 'processed', 'archived');

-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('url', 'youtube', 'article', 'book', 'course', 'song', 'artist', 'other');

-- CreateEnum
CREATE TYPE "ResourceStatus" AS ENUM ('to_explore', 'using', 'done_for_now');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('idea', 'active', 'paused', 'finished', 'archived');

-- CreateEnum
CREATE TYPE "ProjectConceptRole" AS ENUM ('uses', 'learning_for');

-- CreateEnum
CREATE TYPE "Intent" AS ENUM ('for_you', 'learn', 'practice', 'explore', 'create', 'review');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('learn', 'practice', 'explore', 'create', 'review', 'analyze', 'experiment');

-- CreateEnum
CREATE TYPE "ActivityTier" AS ENUM ('required', 'useful', 'interesting');

-- CreateEnum
CREATE TYPE "ActivityStatus" AS ENUM ('suggested', 'accepted', 'done', 'skipped', 'dismissed');

-- CreateEnum
CREATE TYPE "ActivitySource" AS ENUM ('engine', 'user', 'ai');

-- CreateEnum
CREATE TYPE "SessionKind" AS ENUM ('learn', 'practice', 'explore', 'create', 'review', 'analyze', 'experiment');

-- CreateEnum
CREATE TYPE "NoteKind" AS ENUM ('note', 'reflection');

-- CreateEnum
CREATE TYPE "ContextKind" AS ENUM ('focus', 'avoid', 'curious', 'priority');

-- CreateEnum
CREATE TYPE "ContextRefType" AS ENUM ('concept', 'project', 'area');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" UUID NOT NULL,
    "display_name" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "daily_minutes" INTEGER NOT NULL DEFAULT 30,
    "theme" "Theme" NOT NULL DEFAULT 'system',
    "default_space_id" UUID,
    "setup_state" JSONB NOT NULL DEFAULT '{}',
    "preferences" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "spaces" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "domain_key" TEXT NOT NULL DEFAULT 'music',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "spaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concepts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "ConceptKind" NOT NULL DEFAULT 'concept',
    "summary" TEXT,
    "body_md" TEXT,
    "status" "ConceptStatus",
    "starred" BOOLEAN NOT NULL DEFAULT false,
    "module" TEXT,
    "source" "ConceptSource" NOT NULL DEFAULT 'user',
    "origin_type" TEXT,
    "origin_id" UUID,
    "last_engaged_at" TIMESTAMPTZ(6),
    "engagement_count" INTEGER NOT NULL DEFAULT 0,
    "last_feeling" "Feeling",
    "last_session_kind" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concepts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concept_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "from_concept_id" UUID NOT NULL,
    "to_concept_id" UUID NOT NULL,
    "type" "ConceptLinkType" NOT NULL,
    "note" TEXT,
    "source" "ConceptSource" NOT NULL DEFAULT 'user',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concept_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "why" TEXT,
    "status" "GoalStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goal_concepts" (
    "goal_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,

    CONSTRAINT "goal_concepts_pkey" PRIMARY KEY ("goal_id","concept_id")
);

-- CreateTable
CREATE TABLE "inbox_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID,
    "body" TEXT NOT NULL,
    "url" TEXT,
    "url_meta" JSONB,
    "status" "InboxStatus" NOT NULL DEFAULT 'open',
    "processed_into" JSONB NOT NULL DEFAULT '[]',
    "context_type" TEXT,
    "context_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),

    CONSTRAINT "inbox_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "kind" "ResourceKind" NOT NULL DEFAULT 'url',
    "title" TEXT NOT NULL,
    "url" TEXT,
    "author" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "summary" TEXT,
    "status" "ResourceStatus" NOT NULL DEFAULT 'to_explore',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "origin_type" TEXT,
    "origin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'idea',
    "next_step" TEXT,
    "origin_type" TEXT,
    "origin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_concepts" (
    "project_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,
    "role" "ProjectConceptRole" NOT NULL DEFAULT 'uses',

    CONSTRAINT "project_concepts_pkey" PRIMARY KEY ("project_id","concept_id")
);

-- CreateTable
CREATE TABLE "creations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "project_id" UUID,
    "session_id" UUID,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "url" TEXT,
    "description_md" TEXT,
    "origin_type" TEXT,
    "origin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creation_concepts" (
    "creation_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,

    CONSTRAINT "creation_concepts_pkey" PRIMARY KEY ("creation_id","concept_id")
);

-- CreateTable
CREATE TABLE "recommendation_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "local_date" TEXT NOT NULL,
    "intent" "Intent" NOT NULL DEFAULT 'for_you',
    "minutes" INTEGER NOT NULL,
    "engine_version" TEXT NOT NULL,
    "candidates" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recommendation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "type" "ActivityType" NOT NULL,
    "tier" "ActivityTier",
    "title" TEXT NOT NULL,
    "instructions_md" TEXT,
    "reason" TEXT,
    "estimated_minutes" INTEGER,
    "project_id" UUID,
    "resource_id" UUID,
    "status" "ActivityStatus" NOT NULL DEFAULT 'suggested',
    "source" "ActivitySource" NOT NULL DEFAULT 'user',
    "recommendation_run_id" UUID,
    "suggested_for" TEXT,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_concepts" (
    "activity_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,

    CONSTRAINT "activity_concepts_pkey" PRIMARY KEY ("activity_id","concept_id")
);

-- CreateTable
CREATE TABLE "practice_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "kind" "SessionKind" NOT NULL,
    "activity_id" UUID,
    "project_id" UUID,
    "minutes" INTEGER NOT NULL,
    "feeling" "Feeling",
    "note" TEXT,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_concepts" (
    "session_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,

    CONSTRAINT "session_concepts_pkey" PRIMARY KEY ("session_id","concept_id")
);

-- CreateTable
CREATE TABLE "notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID,
    "kind" "NoteKind" NOT NULL DEFAULT 'note',
    "title" TEXT NOT NULL DEFAULT '',
    "body_md" TEXT NOT NULL DEFAULT '',
    "session_id" UUID,
    "creation_id" UUID,
    "project_id" UUID,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "archived_at" TIMESTAMPTZ(6),
    "origin_type" TEXT,
    "origin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "context_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "kind" "ContextKind" NOT NULL,
    "ref_type" "ContextRefType",
    "ref_id" UUID,
    "text" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "cleared_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "context_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "spaces_user_id_idx" ON "spaces"("user_id");

-- CreateIndex
CREATE INDEX "concepts_space_status_idx" ON "concepts"("space_id", "status");

-- CreateIndex
CREATE INDEX "concepts_space_engaged_idx" ON "concepts"("space_id", "last_engaged_at");

-- CreateIndex
CREATE INDEX "concepts_user_id_idx" ON "concepts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "concepts_space_slug_unique" ON "concepts"("space_id", "slug");

-- CreateIndex
CREATE INDEX "concept_links_from_idx" ON "concept_links"("from_concept_id");

-- CreateIndex
CREATE INDEX "concept_links_to_idx" ON "concept_links"("to_concept_id");

-- CreateIndex
CREATE UNIQUE INDEX "concept_links_from_to_type_unique" ON "concept_links"("from_concept_id", "to_concept_id", "type");

-- CreateIndex
CREATE INDEX "goals_space_idx" ON "goals"("space_id");

-- CreateIndex
CREATE INDEX "inbox_items_user_status_idx" ON "inbox_items"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "resources_space_idx" ON "resources"("space_id");

-- CreateIndex
CREATE INDEX "projects_space_idx" ON "projects"("space_id");

-- CreateIndex
CREATE INDEX "creations_space_idx" ON "creations"("space_id");

-- CreateIndex
CREATE INDEX "creations_project_idx" ON "creations"("project_id");

-- CreateIndex
CREATE INDEX "recommendation_runs_user_space_date_idx" ON "recommendation_runs"("user_id", "space_id", "local_date", "intent");

-- CreateIndex
CREATE INDEX "activities_user_space_suggested_idx" ON "activities"("user_id", "space_id", "suggested_for");

-- CreateIndex
CREATE INDEX "activities_user_status_idx" ON "activities"("user_id", "status");

-- CreateIndex
CREATE INDEX "practice_sessions_user_space_occurred_idx" ON "practice_sessions"("user_id", "space_id", "occurred_at");

-- CreateIndex
CREATE INDEX "notes_user_updated_idx" ON "notes"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "notes_user_kind_idx" ON "notes"("user_id", "kind");

-- CreateIndex
CREATE INDEX "context_items_user_space_idx" ON "context_items"("user_id", "space_id", "cleared_at");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_default_space_id_fkey" FOREIGN KEY ("default_space_id") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spaces" ADD CONSTRAINT "spaces_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_links" ADD CONSTRAINT "concept_links_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_links" ADD CONSTRAINT "concept_links_from_concept_id_fkey" FOREIGN KEY ("from_concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_links" ADD CONSTRAINT "concept_links_to_concept_id_fkey" FOREIGN KEY ("to_concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_concepts" ADD CONSTRAINT "goal_concepts_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_concepts" ADD CONSTRAINT "goal_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbox_items" ADD CONSTRAINT "inbox_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbox_items" ADD CONSTRAINT "inbox_items_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_concepts" ADD CONSTRAINT "project_concepts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_concepts" ADD CONSTRAINT "project_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creations" ADD CONSTRAINT "creations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creations" ADD CONSTRAINT "creations_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creations" ADD CONSTRAINT "creations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creations" ADD CONSTRAINT "creations_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "practice_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creation_concepts" ADD CONSTRAINT "creation_concepts_creation_id_fkey" FOREIGN KEY ("creation_id") REFERENCES "creations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creation_concepts" ADD CONSTRAINT "creation_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation_runs" ADD CONSTRAINT "recommendation_runs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation_runs" ADD CONSTRAINT "recommendation_runs_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_recommendation_run_id_fkey" FOREIGN KEY ("recommendation_run_id") REFERENCES "recommendation_runs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_concepts" ADD CONSTRAINT "activity_concepts_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_concepts" ADD CONSTRAINT "activity_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_concepts" ADD CONSTRAINT "session_concepts_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "practice_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_concepts" ADD CONSTRAINT "session_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "practice_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_creation_id_fkey" FOREIGN KEY ("creation_id") REFERENCES "creations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "context_items" ADD CONSTRAINT "context_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "context_items" ADD CONSTRAINT "context_items_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Manually added: Prisma's schema DSL has no declarative CHECK constraint in
-- this version, so this one rule is expressed here instead of in schema.prisma.
-- Enforced defensively in the concepts service too (see src/modules/concepts/service.ts).
ALTER TABLE "concept_links" ADD CONSTRAINT "concept_links_no_self_link" CHECK ("from_concept_id" <> "to_concept_id");
