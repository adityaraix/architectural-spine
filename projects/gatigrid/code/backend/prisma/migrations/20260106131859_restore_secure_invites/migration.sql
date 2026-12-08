/*
  Warnings:

  - You are about to drop the column `managerId` on the `Invite` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[token]` on the table `Invite` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `expiresAt` to the `Invite` table without a default value. This is not possible if the table is not empty.
  - Added the required column `role` to the `Invite` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tempPasswordHash` to the `Invite` table without a default value. This is not possible if the table is not empty.
  - Added the required column `token` to the `Invite` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Invite" DROP CONSTRAINT "Invite_managerId_fkey";

-- AlterTable
ALTER TABLE "Invite" DROP COLUMN "managerId",
ADD COLUMN     "expiresAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "managerMemberId" TEXT,
ADD COLUMN     "role" "CompanyRole" NOT NULL,
ADD COLUMN     "tempPasswordHash" TEXT NOT NULL,
ADD COLUMN     "token" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Invite_token_key" ON "Invite"("token");

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_managerMemberId_fkey" FOREIGN KEY ("managerMemberId") REFERENCES "CompanyMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
