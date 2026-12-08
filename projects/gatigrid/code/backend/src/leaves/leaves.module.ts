import { Module } from '@nestjs/common';
import { LeavesController } from './leaves.controller';
import { LeavesService } from './leaves.service';
import { LeaveAccrualService } from './leave-accrual.service';
import { LeaveApprovalEngine } from './leave-approval-engine.service';
import { LeaveCarryForwardService } from './leave-carry-forward.service';
import { LeaveAttendanceIntegrationService } from './leave-attendance-integration.service';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { AttendanceModule } from '../attendance/attendance.module';

@Module({
  imports: [AttendanceModule],
  controllers: [LeavesController],
  providers: [
    LeavesService,
    LeaveAccrualService,
    LeaveApprovalEngine,
    LeaveCarryForwardService,
    LeaveAttendanceIntegrationService,
    PrismaService,
  ],
  exports: [
    LeavesService,
    LeaveAccrualService,
    LeaveApprovalEngine,
    LeaveCarryForwardService,
    LeaveAttendanceIntegrationService,
  ],
})
export class LeavesModule {}