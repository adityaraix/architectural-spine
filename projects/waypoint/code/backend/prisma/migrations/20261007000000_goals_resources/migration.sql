-- Hand-written (see 20260928010000_flexible_spaces for why `migrate diff`
-- output isn't used verbatim). Additive only: five join tables.

CREATE TABLE "goal_projects" (
    "goal_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    CONSTRAINT "goal_projects_pkey" PRIMARY KEY ("goal_id","project_id")
);

CREATE TABLE "resource_concepts" (
    "resource_id" UUID NOT NULL,
    "concept_id" UUID NOT NULL,
    CONSTRAINT "resource_concepts_pkey" PRIMARY KEY ("resource_id","concept_id")
);

CREATE TABLE "resource_projects" (
    "resource_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    CONSTRAINT "resource_projects_pkey" PRIMARY KEY ("resource_id","project_id")
);

CREATE TABLE "resource_goals" (
    "resource_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    CONSTRAINT "resource_goals_pkey" PRIMARY KEY ("resource_id","goal_id")
);

CREATE INDEX "resource_concepts_concept_idx" ON "resource_concepts"("concept_id");
CREATE INDEX "resource_projects_project_idx" ON "resource_projects"("project_id");
CREATE INDEX "resource_goals_goal_idx" ON "resource_goals"("goal_id");

ALTER TABLE "goal_projects" ADD CONSTRAINT "goal_projects_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "goal_projects" ADD CONSTRAINT "goal_projects_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_concepts" ADD CONSTRAINT "resource_concepts_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_concepts" ADD CONSTRAINT "resource_concepts_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_projects" ADD CONSTRAINT "resource_projects_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_projects" ADD CONSTRAINT "resource_projects_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_goals" ADD CONSTRAINT "resource_goals_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_goals" ADD CONSTRAINT "resource_goals_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
