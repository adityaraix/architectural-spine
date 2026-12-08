/*
  Warnings:

  - A unique constraint covering the columns `[projectId,responderId,responseDate]` on the table `ProjectResponse` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `responseDate` to the `ProjectResponse` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "ProjectResponse_projectId_responderId_key";

-- AlterTable
ALTER TABLE "ProjectResponse" ADD COLUMN     "responseDate" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ProjectResponse_projectId_responderId_responseDate_key" ON "ProjectResponse"("projectId", "responderId", "responseDate");
