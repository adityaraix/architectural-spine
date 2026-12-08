-- CreateTable
CREATE TABLE "daily_updates" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "companyMemberId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_resources" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "links" JSONB,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_resources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_updates_projectId_date_idx" ON "daily_updates"("projectId", "date");

-- CreateIndex
CREATE INDEX "daily_updates_companyMemberId_date_idx" ON "daily_updates"("companyMemberId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_updates_projectId_companyMemberId_date_key" ON "daily_updates"("projectId", "companyMemberId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "project_resources_projectId_key" ON "project_resources"("projectId");

-- AddForeignKey
ALTER TABLE "daily_updates" ADD CONSTRAINT "daily_updates_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_updates" ADD CONSTRAINT "daily_updates_companyMemberId_fkey" FOREIGN KEY ("companyMemberId") REFERENCES "CompanyMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_resources" ADD CONSTRAINT "project_resources_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_resources" ADD CONSTRAINT "project_resources_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "CompanyMember"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
