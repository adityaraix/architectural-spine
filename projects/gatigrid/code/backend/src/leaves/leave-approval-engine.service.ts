import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { LeaveStatus, RecordStatus } from '@prisma/client';
import { LeaveAttendanceIntegrationService } from './leave-attendance-integration.service';

@Injectable()
export class LeaveApprovalEngine {
  private readonly logger = new Logger(LeaveApprovalEngine.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly attendanceIntegration: LeaveAttendanceIntegrationService,
  ) {}

  async buildChain(requestId: string, memberId: string) {
    const member = await this.prisma.companyMember.findUnique({
      where: { id: memberId },
      include: { manager: true },
    });

    if (!member) return;

    const chain: { approverId: string; level: number }[] = [];

    /**
     * Approval Chain Rules:
     * 
     * EMPLOYEE:
     *   Level 1: Manager (if exists)
     *   Level 2: HR
     * 
     * MANAGER:
     *   Level 1: Manager (if has reporting manager)
     *   Level 2: HR
     * 
     * HR:
     *   Level 1: Admin
     * 
     * ADMIN:
     *   No approval needed (auto-approved)
     */

    if (member.role === 'ADMIN') {
      // Admin leaves are auto-approved (no chain needed)
      this.logger.log(`Admin leave request ${requestId} - no approval chain needed`);
      return;
    }

    if (member.role === 'HR') {
      // HR leaves must be approved by Admin only
      const admin = await this.prisma.companyMember.findFirst({
        where: {
          companyId: member.companyId,
          role: 'ADMIN',
          status: RecordStatus.ACTIVE,
        },
      });

      if (admin && admin.id !== memberId) {
        chain.push({ approverId: admin.id, level: 1 });
      }
    } else {
      // EMPLOYEE or MANAGER
      // Level 1: Reporting Manager (if exists)
      if (member.managerId) {
        chain.push({ approverId: member.managerId, level: 1 });
      }

      // Level 2: HR (always required for employees and managers)
      const hr = await this.prisma.companyMember.findFirst({
        where: {
          companyId: member.companyId,
          role: 'HR',
          status: RecordStatus.ACTIVE,
        },
      });

      if (hr && hr.id !== memberId) {
        const level = member.managerId ? 2 : 1; // If no manager, HR is level 1
        chain.push({ approverId: hr.id, level });
      }
    }

    if (chain.length === 0) {
      this.logger.warn(`No approval chain created for request ${requestId}`);
      return;
    }

    await this.prisma.leaveApprovalChain.createMany({
      data: chain.map(c => ({
        leaveRequestId: requestId,
        approverId: c.approverId,
        level: c.level,
      })),
    });

    // Create audit log for chain creation
    await this.createAuditLog(
      requestId, 
      memberId, 
      'CHAIN_CREATED', 
      `Approval chain created with ${chain.length} level(s)`
    );
  }

  async processApproval(requestId: string, approverId: string, action: 'APPROVE' | 'REJECT', note?: string) {
    const leaveRequest = await this.prisma.leaveRequest.findUnique({
      where: { id: requestId },
      include: {
        approvals: {
          orderBy: { level: 'asc' }
        },
        member: true,
        leaveType: true
      }
    });

    if (!leaveRequest) {
      throw new BadRequestException('Leave request not found');
    }

    if (leaveRequest.status !== LeaveStatus.PENDING) {
      throw new BadRequestException(`Cannot process leave request with status: ${leaveRequest.status}`);
    }

    // Find the approver's chain entry
    const approverChain = leaveRequest.approvals.find(
      approval => approval.approverId === approverId && approval.status === LeaveStatus.PENDING
    );

    if (!approverChain) {
      throw new BadRequestException('You are not authorized to approve this request or it has already been processed');
    }

    // Check if this is the correct level to approve
    const pendingApprovals = leaveRequest.approvals.filter(a => a.status === LeaveStatus.PENDING);
    const currentLevel = Math.min(...pendingApprovals.map(a => a.level));

    if (approverChain.level !== currentLevel) {
      throw new BadRequestException(`Request must be approved at level ${currentLevel} first`);
    }

    if (action === 'REJECT') {
      return await this.processRejection(leaveRequest, approverChain, approverId, note);
    } else {
      return await this.processApprovalAction(leaveRequest, approverChain, approverId, note);
    }
  }

  private async processApprovalAction(leaveRequest: any, approverChain: any, approverId: string, note?: string) {
    await this.prisma.$transaction(async (tx) => {
      // Update the approval chain entry
      await tx.leaveApprovalChain.update({
        where: { id: approverChain.id },
        data: {
          status: LeaveStatus.APPROVED,
          actedAt: new Date()
        }
      });

      // Check if this was the final approval
      const remainingApprovals = await tx.leaveApprovalChain.findMany({
        where: {
          leaveRequestId: leaveRequest.id,
          status: LeaveStatus.PENDING
        }
      });

      if (remainingApprovals.length === 0) {
        // All approvals complete - mark request as approved
        await tx.leaveRequest.update({
          where: { id: leaveRequest.id },
          data: { status: LeaveStatus.APPROVED }
        });

        // Create audit log for final approval
        await this.createAuditLog(leaveRequest.id, approverId, 'FINAL_APPROVED', note || 'Leave request fully approved');
      } else {
        // Create audit log for level approval
        await this.createAuditLog(leaveRequest.id, approverId, 'LEVEL_APPROVED', note || `Approved at level ${approverChain.level}`);
      }
    });

    // If this was the final approval, mark leave days in attendance
    const updatedRequest = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveRequest.id }
    });
    
    if (updatedRequest?.status === LeaveStatus.APPROVED) {
      try {
        await this.attendanceIntegration.createAttendanceForLeave(leaveRequest.id);
      } catch (error) {
        this.logger.error(`Failed to create attendance for leave: ${error.message}`, error.stack);
        // Don't throw - attendance creation failure shouldn't break approval
      }
    }

    return { message: 'Leave request approved successfully' };
  }

  private async processRejection(leaveRequest: any, approverChain: any, approverId: string, note?: string) {
    const currentYear = leaveRequest.fromDate.getFullYear();
    
    // Find the balance to refund
    const balance = await this.prisma.leaveBalance.findFirst({
      where: {
        companyMemberId: leaveRequest.companyMemberId,
        leaveTypeId: leaveRequest.leaveTypeId,
        year: currentYear
      }
    });

    if (!balance) {
      throw new BadRequestException(`No leave balance found for year ${currentYear}`);
    }

    await this.prisma.$transaction(async (tx) => {
      // Update the approval chain entry
      await tx.leaveApprovalChain.update({
        where: { id: approverChain.id },
        data: {
          status: LeaveStatus.REJECTED,
          actedAt: new Date()
        }
      });

      // Mark all other pending approvals as rejected
      await tx.leaveApprovalChain.updateMany({
        where: {
          leaveRequestId: leaveRequest.id,
          status: LeaveStatus.PENDING
        },
        data: { status: LeaveStatus.REJECTED }
      });

      // Update leave request status
      await tx.leaveRequest.update({
        where: { id: leaveRequest.id },
        data: { status: LeaveStatus.REJECTED }
      });

      // Refund the balance
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: { balance: { increment: leaveRequest.days } }
      });

      // Create audit log for rejection
      await this.createAuditLog(leaveRequest.id, approverId, 'REJECTED', note || 'Leave request rejected');
    });

    // Remove any attendance records if they were created
    try {
      await this.attendanceIntegration.removeAttendanceForLeave(leaveRequest.id);
    } catch (error) {
      this.logger.error(`Failed to remove attendance for rejected leave: ${error.message}`, error.stack);
      // Don't throw - attendance removal failure shouldn't break rejection
    }

    return { message: 'Leave request rejected and balance refunded' };
  }

  async getPendingApprovalsForUser(approverId: string) {
    const approvals = await this.prisma.leaveApprovalChain.findMany({
      where: {
        approverId,
        status: LeaveStatus.PENDING
      },
      include: {
        leaveRequest: {
          include: {
            member: {
              include: { user: true }
            },
            leaveType: true,
            approvals: {
              orderBy: { level: 'asc' }
            }
          }
        }
      }
    });

    // Filter to only show requests where this approver is at the current level
    const validApprovals = approvals.filter(approval => {
      const pendingApprovals = approval.leaveRequest.approvals.filter(a => a.status === LeaveStatus.PENDING);
      const currentLevel = Math.min(...pendingApprovals.map(a => a.level));
      return approval.level === currentLevel;
    });

    return validApprovals.map(approval => ({
      id: approval.leaveRequest.id,
      employee: {
        name: `${approval.leaveRequest.member.user.firstName} ${approval.leaveRequest.member.user.lastName}`,
        email: approval.leaveRequest.member.user.email
      },
      leaveType: approval.leaveRequest.leaveType.name,
      fromDate: approval.leaveRequest.fromDate,
      toDate: approval.leaveRequest.toDate,
      days: approval.leaveRequest.days,
      reason: approval.leaveRequest.reason,
      appliedAt: approval.leaveRequest.createdAt,
      approvalLevel: approval.level
    }));
  }

  private async createAuditLog(requestId: string, actorId: string, action: string, note?: string) {
    try {
      await this.prisma.leaveAuditLog.create({
        data: {
          leaveRequestId: requestId,
          actorId,
          action,
          note
        }
      });
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error.message}`, error.stack);
      // Don't throw - audit log failure shouldn't break the main operation
    }
  }

  async getAuditTrail(requestId: string) {
    return await this.prisma.leaveAuditLog.findMany({
      where: { leaveRequestId: requestId },
      include: {
        actor: {
          include: { user: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
  }
}
