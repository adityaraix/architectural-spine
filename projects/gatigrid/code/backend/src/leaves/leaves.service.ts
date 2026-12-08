import { Injectable, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateLeaveTypeDto } from './dto/create-leave-type.dto';
import { CreateLeavePolicyDto } from './dto/create-leave-policy.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { RecordStatus, HalfDayType } from '@prisma/client';
import { LeaveStatus } from '@prisma/client';
import { LeaveApprovalEngine } from './leave-approval-engine.service';
import { LeaveAttendanceIntegrationService } from './leave-attendance-integration.service';

@Injectable()
export class LeavesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approvalEngine: LeaveApprovalEngine,
    private readonly attendanceIntegration: LeaveAttendanceIntegrationService,
  ) {}

  // Leave Type Management
  async createLeaveType(companyId: string, dto: CreateLeaveTypeDto) {
    const exists = await this.prisma.leaveType.findFirst({
      where: { companyId, code: dto.code.toUpperCase(), status: RecordStatus.ACTIVE },
    });

    if (exists) throw new ConflictException('Leave type already exists');

    return this.prisma.leaveType.create({
      data: {
        companyId,
        name: dto.name,
        code: dto.code.toUpperCase(),
        paid: dto.paid,
        description: dto.description,
        colorCode: dto.colorCode,
        status: RecordStatus.ACTIVE,
      },
    });
  }

  async getLeaveTypes(companyId: string) {
    return this.prisma.leaveType.findMany({
      where: { companyId, status: RecordStatus.ACTIVE },
      include: {
        policies: {
          where: {
            effectiveTo: null // Only active policies
          }
        }
      }
    });
  }

  async updateLeaveType(id: string, companyId: string, dto: Partial<CreateLeaveTypeDto>) {
    const leaveType = await this.prisma.leaveType.findFirst({
      where: { id, companyId, status: RecordStatus.ACTIVE },
    });

    if (!leaveType) throw new BadRequestException('Leave type not found');

    // Check if code is being changed and if it conflicts
    if (dto.code && dto.code !== leaveType.code) {
      const exists = await this.prisma.leaveType.findFirst({
        where: { 
          companyId, 
          code: dto.code.toUpperCase(), 
          status: RecordStatus.ACTIVE,
          id: { not: id }
        },
      });

      if (exists) throw new ConflictException('Leave type code already exists');
    }

    return this.prisma.leaveType.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code.toUpperCase() }),
        ...(dto.paid !== undefined && { paid: dto.paid }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.colorCode && { colorCode: dto.colorCode }),
      },
    });
  }

  // Leave Policy Management
  async createLeavePolicy(companyId: string, dto: CreateLeavePolicyDto) {
    const exists = await this.prisma.leavePolicy.findFirst({
      where: { companyId, leaveTypeId: dto.leaveTypeId, effectiveTo: null },
    });

    if (exists) throw new ConflictException('Active policy already exists for this leave type');

    return this.prisma.leavePolicy.create({
      data: {
        companyId,
        leaveTypeId: dto.leaveTypeId,
        monthlyQuota: dto.monthlyQuota,
        yearlyQuota: dto.yearlyQuota,
        carryForward: dto.carryForward,
        carryForwardMax: dto.carryForwardMax,
        minDays: dto.minDays ?? 1,
        maxDays: dto.maxDays ?? 30,
        allowProbation: dto.allowProbation ?? false,
        advanceNoticeDays: dto.advanceNoticeDays ?? 0,
        requiresApproval: dto.requiresApproval ?? true,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
      },
    });
  }

  async getLeavePolicies(companyId: string) {
    return this.prisma.leavePolicy.findMany({
      where: { companyId },
      include: { leaveType: true },
      orderBy: { effectiveFrom: 'desc' }
    });
  }

  async updateLeavePolicy(id: string, companyId: string, dto: Partial<CreateLeavePolicyDto>) {
    const policy = await this.prisma.leavePolicy.findFirst({
      where: { id, companyId },
    });

    if (!policy) throw new BadRequestException('Leave policy not found');

    return this.prisma.leavePolicy.update({
      where: { id },
      data: {
        ...(dto.monthlyQuota !== undefined && { monthlyQuota: dto.monthlyQuota }),
        ...(dto.yearlyQuota !== undefined && { yearlyQuota: dto.yearlyQuota }),
        ...(dto.carryForward !== undefined && { carryForward: dto.carryForward }),
        ...(dto.carryForwardMax !== undefined && { carryForwardMax: dto.carryForwardMax }),
        ...(dto.minDays !== undefined && { minDays: dto.minDays }),
        ...(dto.maxDays !== undefined && { maxDays: dto.maxDays }),
        ...(dto.allowProbation !== undefined && { allowProbation: dto.allowProbation }),
        ...(dto.advanceNoticeDays !== undefined && { advanceNoticeDays: dto.advanceNoticeDays }),
        ...(dto.requiresApproval !== undefined && { requiresApproval: dto.requiresApproval }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && { effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null }),
      },
    });
  }

  // Leave Balance Management
  async getLeaveBalances(memberId: string, year?: number) {
    const currentYear = year || new Date().getFullYear();
    
    // Get existing balances
    const balances = await this.prisma.leaveBalance.findMany({
      where: {
        companyMemberId: memberId,
        year: currentYear
      },
      include: { leaveType: true }
    });

    // If no balances exist, auto-initialize them
    if (balances.length === 0) {
      await this.initializeEmployeeBalances(memberId);
      
      // Fetch the newly created balances
      return this.prisma.leaveBalance.findMany({
        where: {
          companyMemberId: memberId,
          year: currentYear
        },
        include: { leaveType: true }
      });
    }

    return balances;
  }

  // Leave Request Management
  async applyLeave(memberId: string, dto: CreateLeaveRequestDto) {
    const from = new Date(dto.fromDate);
    const to = new Date(dto.toDate);
    
    // Get member details including company and role
    const member = await this.prisma.companyMember.findFirst({
      where: { id: memberId },
      include: { company: true }
    });

    if (!member) {
      throw new BadRequestException('Member not found');
    }
    
    // Validate date range
    await this.validateLeaveRequest(memberId, dto, from, to);
    
    // Calculate business days excluding holidays
    let days = await this.calculateBusinessDaysExcludingHolidays(from, to, member.companyId);
    
    // Handle half-day leaves
    const halfDayType = dto.halfDayType || HalfDayType.NONE;
    if (halfDayType !== HalfDayType.NONE) {
      // For half-day, only single day is allowed
      if (from.toDateString() !== to.toDateString()) {
        throw new BadRequestException('Half-day leave can only be applied for a single day');
      }
      days = 0.5;
    }
    
    // Get current balance for the leave type and year
    const currentYear = from.getFullYear();
    const balance = await this.prisma.leaveBalance.findFirst({
      where: { 
        companyMemberId: memberId, 
        leaveTypeId: dto.leaveTypeId,
        year: currentYear
      }
    });

    if (!balance) {
      throw new BadRequestException(`No leave balance found for the requested leave type in year ${currentYear}`);
    }

    if (balance.balance < days) {
      throw new BadRequestException(
        `Insufficient leave balance. Required: ${days} days, Available: ${balance.balance} days`
      );
    }

    // Check for overlapping leave requests
    await this.checkOverlappingLeave(memberId, from, to);

    // Determine initial status based on role
    const initialStatus = member.role === 'ADMIN' ? LeaveStatus.APPROVED : LeaveStatus.PENDING;

    // Create leave request in a transaction
    const leave = await this.prisma.$transaction(async (tx) => {
      // Create the leave request
      const leaveRequest = await tx.leaveRequest.create({
        data: {
          companyMemberId: memberId,
          leaveTypeId: dto.leaveTypeId,
          fromDate: from,
          toDate: to,
          days,
          halfDayType,
          reason: dto.reason,
          attachmentUrl: dto.attachmentUrl,
          status: initialStatus
        }
      });

      // Deduct balance immediately (soft lock)
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: { balance: { decrement: days } }
      });

      return leaveRequest;
    });

    // Build approval chain (will be empty for ADMIN)
    await this.approvalEngine.buildChain(leave.id, memberId);

    // If admin, create attendance records immediately
    if (member.role === 'ADMIN') {
      try {
        await this.attendanceIntegration.createAttendanceForLeave(leave.id);
      } catch (error) {
        console.error('Failed to create attendance for admin leave:', error);
      }
    }

    return leave;
  }

  async getMyLeaveRequests(memberId: string) {
    return this.prisma.leaveRequest.findMany({
      where: { companyMemberId: memberId },
      include: {
        leaveType: true,
        approvals: {
          include: {
            approver: {
              include: { user: true }
            }
          },
          orderBy: { level: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async cancelLeaveRequest(requestId: string, memberId: string) {
    const leaveRequest = await this.prisma.leaveRequest.findFirst({
      where: {
        id: requestId,
        companyMemberId: memberId
      }
    });

    if (!leaveRequest) {
      throw new BadRequestException('Leave request not found');
    }

    if (leaveRequest.status !== LeaveStatus.PENDING && leaveRequest.status !== LeaveStatus.APPROVED) {
      throw new BadRequestException('Only pending or approved leave requests can be cancelled');
    }

    // Check if leave has already started
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    if (leaveRequest.fromDate <= now) {
      throw new BadRequestException('Cannot cancel leave that has already started');
    }

    const currentYear = leaveRequest.fromDate.getFullYear();
    const balance = await this.prisma.leaveBalance.findFirst({
      where: {
        companyMemberId: memberId,
        leaveTypeId: leaveRequest.leaveTypeId,
        year: currentYear
      }
    });

    if (!balance) {
      throw new BadRequestException(`No leave balance found for year ${currentYear}`);
    }

    // Cancel request and refund balance
    await this.prisma.$transaction(async (tx) => {
  // 1️⃣ Cancel leave request
  await tx.leaveRequest.update({
    where: { id: requestId },
    data: { status: LeaveStatus.CANCELLED },
  });

  // 2️⃣ Cancel all approval steps
  await tx.leaveApprovalChain.updateMany({
    where: {
      leaveRequestId: requestId,
      status: {
        in: ['PENDING', 'APPROVED'],
      },
    },
    data: {
      status: 'CANCELLED',
      actedAt: new Date(),
    },
  });

  // 3️⃣ Refund leave balance
  await tx.leaveBalance.update({
    where: { id: balance.id },
    data: { balance: { increment: leaveRequest.days } },
  });
});


    // Remove attendance records if leave was approved
    if (leaveRequest.status === LeaveStatus.APPROVED) {
      await this.attendanceIntegration.removeAttendanceForLeave(requestId);
    }

    return { message: 'Leave request cancelled successfully' };
  }

  // Approval Management
  async approveLeave(requestId: string, approverId: string, note?: string) {
    return this.approvalEngine.processApproval(requestId, approverId, 'APPROVE', note);
  }

  async rejectLeave(requestId: string, approverId: string, note?: string) {
    return this.approvalEngine.processApproval(requestId, approverId, 'REJECT', note);
  }

  async getPendingApprovals(approverId: string) {
    return this.approvalEngine.getPendingApprovalsForUser(approverId);
  }

  async getAuditTrail(requestId: string) {
    return this.approvalEngine.getAuditTrail(requestId);
  }

  // Team Leave Management (for Managers)
  async getTeamLeaves(managerId: string, filters?: {
    status?: LeaveStatus;
    leaveTypeId?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    // Get manager's team members
    const teamMembers = await this.prisma.companyMember.findMany({
      where: { managerId },
      select: { id: true },
    });

    const memberIds = teamMembers.map((m) => m.id);

    const where: any = {
      companyMemberId: { in: memberIds },
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.leaveTypeId) {
      where.leaveTypeId = filters.leaveTypeId;
    }

    if (filters?.fromDate || filters?.toDate) {
      where.OR = [
        {
          fromDate: {
            gte: filters.fromDate ? new Date(filters.fromDate) : undefined,
            lte: filters.toDate ? new Date(filters.toDate) : undefined,
          },
        },
        {
          toDate: {
            gte: filters.fromDate ? new Date(filters.fromDate) : undefined,
            lte: filters.toDate ? new Date(filters.toDate) : undefined,
          },
        },
      ];
    }

    return this.prisma.leaveRequest.findMany({
      where,
      include: {
        leaveType: true,
        member: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        approvals: {
          include: {
            approver: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
          orderBy: { level: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTeamLeaveCalendar(managerId: string, month: number, year: number) {
    // Get manager's team members
    const teamMembers = await this.prisma.companyMember.findMany({
      where: { managerId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const memberIds = teamMembers.map((m) => m.id);

    // Get leaves for the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const leaves = await this.prisma.leaveRequest.findMany({
      where: {
        companyMemberId: { in: memberIds },
        status: { in: [LeaveStatus.APPROVED, LeaveStatus.PENDING] },
        OR: [
          {
            fromDate: {
              gte: startDate,
              lte: endDate,
            },
          },
          {
            toDate: {
              gte: startDate,
              lte: endDate,
            },
          },
          {
            AND: [
              { fromDate: { lte: startDate } },
              { toDate: { gte: endDate } },
            ],
          },
        ],
      },
      include: {
        leaveType: true,
        member: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    return {
      month,
      year,
      teamMembers: teamMembers.map((m) => ({
        id: m.id,
        name: `${m.user.firstName} ${m.user.lastName}`,
        jobTitle: m.jobTitle,
      })),
      leaves: leaves.map((l) => ({
        id: l.id,
        memberId: l.companyMemberId,
        memberName: `${l.member.user.firstName} ${l.member.user.lastName}`,
        leaveType: l.leaveType.name,
        leaveTypeColor: l.leaveType.colorCode,
        fromDate: l.fromDate,
        toDate: l.toDate,
        days: l.days,
        halfDayType: l.halfDayType,
        status: l.status,
      })),
    };
  }

  // Company-wide Leave Management (for HR/Admin)
  async getCompanyLeaves(companyId: string, filters?: {
    employeeId?: string;
    departmentId?: string;
    status?: LeaveStatus;
    leaveTypeId?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = {
      member: {
        companyId,
      },
    };

    if (filters?.employeeId) {
      where.companyMemberId = filters.employeeId;
    }

    if (filters?.departmentId) {
      where.member.departmentId = filters.departmentId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.leaveTypeId) {
      where.leaveTypeId = filters.leaveTypeId;
    }

    if (filters?.fromDate || filters?.toDate) {
      where.OR = [
        {
          fromDate: {
            gte: filters.fromDate ? new Date(filters.fromDate) : undefined,
            lte: filters.toDate ? new Date(filters.toDate) : undefined,
          },
        },
        {
          toDate: {
            gte: filters.fromDate ? new Date(filters.fromDate) : undefined,
            lte: filters.toDate ? new Date(filters.toDate) : undefined,
          },
        },
      ];
    }

    const [leaves, total] = await Promise.all([
      this.prisma.leaveRequest.findMany({
        where,
        include: {
          leaveType: true,
          member: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              department: true,
            },
          },
          approvals: {
            include: {
              approver: {
                include: {
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
            },
            orderBy: { level: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.leaveRequest.count({ where }),
    ]);

    return {
      data: leaves,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Employee Balance Initialization
  async initializeEmployeeBalances(memberId: string): Promise<void> {
    const member = await this.prisma.companyMember.findUnique({
      where: { id: memberId },
      include: { company: true },
    });

    if (!member) {
      throw new BadRequestException('Member not found');
    }

    const currentYear = new Date().getFullYear();

    // Get all active leave types for the company
    const leaveTypes = await this.prisma.leaveType.findMany({
      where: {
        companyId: member.companyId,
        status: RecordStatus.ACTIVE,
      },
      include: {
        policies: {
          where: {
            effectiveFrom: { lte: new Date() },
            OR: [
              { effectiveTo: null },
              { effectiveTo: { gte: new Date() } },
            ],
          },
          orderBy: { effectiveFrom: 'desc' },
          take: 1,
        },
      },
    });

    for (const leaveType of leaveTypes) {
      const policy = leaveType.policies[0];
      if (!policy) continue;

      // Check if balance already exists
      const existingBalance = await this.prisma.leaveBalance.findUnique({
        where: {
          companyMemberId_leaveTypeId_year: {
            companyMemberId: memberId,
            leaveTypeId: leaveType.id,
            year: currentYear,
          },
        },
      });

      if (existingBalance) continue;

      // Calculate pro-rated quota based on join date
      const quota = member.joinDate
        ? this.calculateProRatedQuota(policy.yearlyQuota, member.joinDate, currentYear)
        : policy.yearlyQuota;

      // Create balance
      await this.prisma.leaveBalance.create({
        data: {
          companyMemberId: memberId,
          leaveTypeId: leaveType.id,
          year: currentYear,
          balance: quota,
          carriedForward: 0,
        },
      });
    }
  }

  async initializeAllEmployeeBalances(companyId: string): Promise<{ initialized: number; skipped: number }> {
    // Get all active company members
    const members = await this.prisma.companyMember.findMany({
      where: { 
        companyId,
        status: RecordStatus.ACTIVE 
      },
    });

    let initialized = 0;
    let skipped = 0;

    for (const member of members) {
      try {
        const currentYear = new Date().getFullYear();
        
        // Check if member already has balances
        const existingBalances = await this.prisma.leaveBalance.findMany({
          where: {
            companyMemberId: member.id,
            year: currentYear
          }
        });

        if (existingBalances.length > 0) {
          skipped++;
          continue;
        }

        await this.initializeEmployeeBalances(member.id);
        initialized++;
      } catch (error) {
        console.error(`Failed to initialize balances for member ${member.id}:`, error);
        skipped++;
      }
    }

    return { initialized, skipped };
  }

  private calculateProRatedQuota(yearlyQuota: number, joinDate: Date, year: number): number {
    const join = new Date(joinDate);
    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year, 11, 31);

    // If joined before the year, return full quota
    if (join < yearStart) {
      return yearlyQuota;
    }

    // If joined after the year, return 0
    if (join > yearEnd) {
      return 0;
    }

    // Calculate remaining months
    const remainingMonths = 12 - join.getMonth();
    const proRatedQuota = (yearlyQuota / 12) * remainingMonths;

    return Math.round(proRatedQuota * 100) / 100; // Round to 2 decimal places
  }

  // Holiday integration methods
  async getHolidaysInRange(companyId: string, fromDate: Date, toDate: Date) {
    return this.prisma.companyHoliday.findMany({
      where: {
        companyId,
        date: {
          gte: fromDate,
          lte: toDate
        }
      },
      orderBy: { date: 'asc' }
    });
  }

  async calculateLeaveDaysPreview(
    memberId: string, 
    fromDate: string, 
    toDate: string
  ) {
    const member = await this.prisma.companyMember.findFirst({
      where: { id: memberId },
      include: { company: true }
    });

    if (!member) {
      throw new BadRequestException('Member not found');
    }

    const from = new Date(fromDate);
    const to = new Date(toDate);

    // Get holidays in the range
    const holidays = await this.getHolidaysInRange(member.companyId, from, to);
    
    // Calculate different day counts
    const totalDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const businessDays = this.calculateBusinessDays(from, to);
    const businessDaysExcludingHolidays = await this.calculateBusinessDaysExcludingHolidays(from, to, member.companyId);
    const weekendDays = totalDays - businessDays;
    const holidayDays = holidays.length;

    return {
      fromDate: from,
      toDate: to,
      totalDays,
      businessDays,
      businessDaysExcludingHolidays,
      weekendDays,
      holidayDays,
      leaveDeduction: businessDaysExcludingHolidays, // This is what will be deducted
      holidays: holidays.map(h => ({
        name: h.name,
        date: h.date
      }))
    };
  }

  // Private helper methods
  private async validateLeaveRequest(
    memberId: string, 
    dto: CreateLeaveRequestDto, 
    from: Date, 
    to: Date
  ): Promise<void> {
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
    
    // Validate date range
    if (from > to) {
      throw new BadRequestException('From date cannot be after to date');
    }

    // Validate not applying for past dates (allow today)
    if (from < now) {
      throw new BadRequestException('Cannot apply for leave on past dates');
    }

    // Validate leave type exists and is active
    const leaveType = await this.prisma.leaveType.findFirst({
      where: { 
        id: dto.leaveTypeId, 
        status: RecordStatus.ACTIVE 
      },
      include: {
        company: {
          include: {
            members: {
              where: { id: memberId }
            }
          }
        }
      }
    });

    if (!leaveType) {
      throw new BadRequestException('Invalid or inactive leave type');
    }

    if (leaveType.company.members.length === 0) {
      throw new BadRequestException('Leave type not available for your company');
    }

    // Validate maximum leave duration (e.g., 30 days)
    const maxDuration = 30;
    const requestedDays = this.calculateBusinessDays(from, to);
    if (requestedDays > maxDuration) {
      throw new BadRequestException(`Leave duration cannot exceed ${maxDuration} business days`);
    }
  }

  private calculateBusinessDays(from: Date, to: Date): number {
    let count = 0;
    const current = new Date(from);
    
    while (current <= to) {
      const dayOfWeek = current.getDay();
      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    return count;
  }

  // Enhanced method that considers holidays
  private async calculateBusinessDaysExcludingHolidays(
    from: Date, 
    to: Date, 
    companyId: string
  ): Promise<number> {
    let count = 0;
    const current = new Date(from);
    
    // Get company holidays in the date range
    const holidays = await this.prisma.companyHoliday.findMany({
      where: {
        companyId,
        date: {
          gte: from,
          lte: to
        }
      }
    });
    
    const holidayDates = new Set(
      holidays.map(h => h.date.toISOString().split('T')[0])
    );
    
    while (current <= to) {
      const dayOfWeek = current.getDay();
      const currentDateStr = current.toISOString().split('T')[0];
      
      // Skip weekends and holidays
      if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidayDates.has(currentDateStr)) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    return count;
  }

  private async checkOverlappingLeave(memberId: string, from: Date, to: Date): Promise<void> {
    const overlappingLeave = await this.prisma.leaveRequest.findFirst({
      where: {
        companyMemberId: memberId,
        status: {
          in: [LeaveStatus.PENDING, LeaveStatus.APPROVED]
        },
        OR: [
          // New leave starts during existing leave
          {
            AND: [
              { fromDate: { lte: from } },
              { toDate: { gte: from } }
            ]
          },
          // New leave ends during existing leave
          {
            AND: [
              { fromDate: { lte: to } },
              { toDate: { gte: to } }
            ]
          },
          // New leave completely contains existing leave
          {
            AND: [
              { fromDate: { gte: from } },
              { toDate: { lte: to } }
            ]
          },
          // Existing leave completely contains new leave
          {
            AND: [
              { fromDate: { lte: from } },
              { toDate: { gte: to } }
            ]
          }
        ]
      },
      include: {
        leaveType: true
      }
    });

    if (overlappingLeave) {
      throw new ConflictException(
        `Leave request overlaps with existing ${overlappingLeave.leaveType.name} ` +
        `from ${overlappingLeave.fromDate.toISOString().split('T')[0]} ` +
        `to ${overlappingLeave.toDate.toISOString().split('T')[0]} ` +
        `(Status: ${overlappingLeave.status})`
      );
    }
  }

  // Carry Forward Settings Management
  async getCarryForwardSettings(companyId: string) {
    const settings = await this.prisma.companySettings.findUnique({
      where: { companyId },
      select: { carryForwardExecutionDate: true }
    });

    return {
      executionDate: settings?.carryForwardExecutionDate || '01-01' // Default to Jan 1st
    };
  }

  async saveCarryForwardSettings(companyId: string, executionDate: string) {
    // Validate date format (MM-DD)
    const dateRegex = /^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
    if (!dateRegex.test(executionDate)) {
      throw new BadRequestException('Invalid date format. Use MM-DD format (e.g., 01-01)');
    }

    // Upsert company settings
    const settings = await this.prisma.companySettings.upsert({
      where: { companyId },
      create: {
        companyId,
        carryForwardExecutionDate: executionDate,
      },
      update: {
        carryForwardExecutionDate: executionDate,
      },
    });

    return {
      executionDate: settings.carryForwardExecutionDate,
      message: 'Carry forward settings saved successfully'
    };
  }
}
