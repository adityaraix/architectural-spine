-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "withdrawnAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Ticket_withdrawnAt_idx" ON "Ticket"("withdrawnAt");
