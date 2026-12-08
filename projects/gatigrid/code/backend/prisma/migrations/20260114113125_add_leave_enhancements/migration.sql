/*
  Warnings:

  - A unique constraint covering the columns `[companyId,code]` on the table `LeaveType` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `LeaveRequest` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "HalfDayType" AS ENUM ('NONE', 'FIRST_HALF', 'SECOND_HALF');

-- AlterEnum
ALTER TYPE "LeaveStatus" ADD VALUE 'CANCELLED';

-- AlterTable
ALTER TABLE "DailyAttendance" ADD COLUMN     "leaveRequestId" TEXT;

-- AlterTable
ALTER TABLE "LeaveBalance" ADD COLUMN     "carriedForward" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "LeavePolicy" ADD COLUMN     "advanceNoticeDays" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "allowProbation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "minDays" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "requiresApproval" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "LeaveRequest" ADD COLUMN     "attachmentUrl" TEXT,
ADD COLUMN     "halfDayType" "HalfDayType" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "LeaveType" ADD COLUMN     "colorCode" TEXT,
ADD COLUMN     "description" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "LeaveType_companyId_code_key" ON "LeaveType"("companyId", "code");

-- AddForeignKey
ALTER TABLE "DailyAttendance" ADD CONSTRAINT "DailyAttendance_leaveRequestId_fkey" FOREIGN KEY ("leaveRequestId") REFERENCES "LeaveRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
