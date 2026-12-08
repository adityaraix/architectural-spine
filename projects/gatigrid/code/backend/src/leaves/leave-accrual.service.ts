import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RecordStatus } from '@prisma/client';

@Injectable()
export class LeaveAccrualService {
  private readonly logger = new Logger(LeaveAccrualService.name);

  constructor(private readonly prisma: PrismaService) {}

  // Run on the 1st of every month at 2 AM
  @Cron('0 2 1 * *')
  async processMonthlyAccrual() {
    const now = new Date();
    const month = now.getMonth() + 1; // 1-12
    const year = now.getFullYear();

    this.logger.log(`Starting monthly accrual processing for ${month}/${year}`);

    try {
      const companies = await this.prisma.company.findMany({
        where: { status: RecordStatus.ACTIVE },
        include: {
          members: {
            where: { status: RecordStatus.ACTIVE },
            include: { user: true }
          },
          leaveTypes: {
            where: { status: RecordStatus.ACTIVE },
            include: {
              policies: {
                where: {
                  effectiveFrom: { lte: now },
                  OR: [
                    { effectiveTo: null },
                    { effectiveTo: { gte: now } }
                  ]
                }
              }
            }
          }
        }
      });

      for (const company of companies) {
        await this.processCompanyAccrual(company, month, year);
      }

      this.logger.log(`Monthly accrual processing completed for ${month}/${year}`);
    } catch (error) {
      this.logger.error(`Monthly accrual processing failed: ${error.message}`, error.stack);
    }
  }

  async processCompanyAccrual(company: any, month: number, year: number) {
    this.logger.log(`Processing accrual for company: ${company.name}`);

    // Check if accrual already processed for this month
    const existingLog = await this.prisma.leaveAccrualLog.findFirst({
      where: {
        companyId: company.id,
        month,
        year
      }
    });

    if (existingLog) {
      this.logger.log(`Accrual already processed for ${company.name} in ${month}/${year}`);
      return;
    }

    for (const leaveType of company.leaveTypes) {
      const activePolicy = leaveType.policies[0]; // Should be only one active policy
      if (!activePolicy) continue;

      await this.processLeaveTypeAccrual(
        company.id,
        leaveType,
        activePolicy,
        company.members,
        month,
        year
      );
    }
  }

  private async processLeaveTypeAccrual(
    companyId: string,
    leaveType: any,
    policy: any,
    members: any[],
    month: number,
    year: number
  ) {
    this.logger.log(`Processing ${leaveType.name} accrual for ${members.length} members`);

    const accrualPromises = members.map(member => 
      this.processMemberAccrual(member.id, leaveType.id, policy, year)
    );

    await Promise.all(accrualPromises);

    // Log the accrual run
    await this.prisma.leaveAccrualLog.create({
      data: {
        companyId,
        leaveTypeId: leaveType.id,
        month,
        year,
        quotaAdded: policy.monthlyQuota
      }
    });

    this.logger.log(`Completed ${leaveType.name} accrual processing`);
  }

  private async processMemberAccrual(
    memberId: string,
    leaveTypeId: string,
    policy: any,
    year: number
  ) {
    // Get or create balance record
    let balance = await this.prisma.leaveBalance.findUnique({
      where: {
        companyMemberId_leaveTypeId_year: {
          companyMemberId: memberId,
          leaveTypeId,
          year
        }
      }
    });

    if (!balance) {
      balance = await this.prisma.leaveBalance.create({
        data: {
          companyMemberId: memberId,
          leaveTypeId,
          year,
          balance: 0
        }
      });
    }

    // Calculate new balance: min(currentBalance + monthlyQuota, yearlyQuota)
    const newBalance = Math.min(
      balance.balance + policy.monthlyQuota,
      policy.yearlyQuota
    );

    // Update balance if there's a change
    if (newBalance !== balance.balance) {
      await this.prisma.leaveBalance.update({
        where: { id: balance.id },
        data: { balance: newBalance }
      });
    }
  }

  // Manual trigger for testing or catch-up processing
  async processAccrualForMonth(month: number, year: number) {
    this.logger.log(`Manual accrual processing triggered for ${month}/${year}`);
    
    const companies = await this.prisma.company.findMany({
      where: { status: RecordStatus.ACTIVE },
      include: {
        members: {
          where: { status: RecordStatus.ACTIVE },
          include: { user: true }
        },
        leaveTypes: {
          where: { status: RecordStatus.ACTIVE },
          include: {
            policies: {
              where: {
                effectiveFrom: { lte: new Date(year, month - 1, 1) },
                OR: [
                  { effectiveTo: null },
                  { effectiveTo: { gte: new Date(year, month - 1, 1) } }
                ]
              }
            }
          }
        }
      }
    });

    for (const company of companies) {
      await this.processCompanyAccrual(company, month, year);
    }
  }

  // Year-end carry-forward processing
  @Cron('0 3 1 1 *') // January 1st at 3 AM
  async processYearEndCarryForward() {
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;

    this.logger.log(`Starting year-end carry-forward processing from ${previousYear} to ${currentYear}`);

    try {
      const companies = await this.prisma.company.findMany({
        where: { status: RecordStatus.ACTIVE },
        include: {
          leaveTypes: {
            where: { status: RecordStatus.ACTIVE },
            include: {
              policies: {
                where: {
                  carryForward: true,
                  effectiveFrom: { lte: new Date() },
                  OR: [
                    { effectiveTo: null },
                    { effectiveTo: { gte: new Date() } }
                  ]
                }
              }
            }
          }
        }
      });

      for (const company of companies) {
        await this.processCompanyCarryForward(company, previousYear, currentYear);
      }

      this.logger.log(`Year-end carry-forward processing completed`);
    } catch (error) {
      this.logger.error(`Year-end carry-forward processing failed: ${error.message}`, error.stack);
    }
  }

  private async processCompanyCarryForward(company: any, previousYear: number, currentYear: number) {
    for (const leaveType of company.leaveTypes) {
      const policy = leaveType.policies[0];
      if (!policy || !policy.carryForward) continue;

      // Get all previous year balances for this leave type
      const previousBalances = await this.prisma.leaveBalance.findMany({
        where: {
          leaveTypeId: leaveType.id,
          year: previousYear,
          member: {
            companyId: company.id,
            status: RecordStatus.ACTIVE
          }
        },
        include: { member: true }
      });

      for (const prevBalance of previousBalances) {
        // Calculate carry-forward amount
        const carryForwardAmount = Math.min(
          prevBalance.balance,
          policy.carryForwardMax
        );

        if (carryForwardAmount > 0) {
          // Create or update current year balance
          await this.prisma.leaveBalance.upsert({
            where: {
              companyMemberId_leaveTypeId_year: {
                companyMemberId: prevBalance.companyMemberId,
                leaveTypeId: leaveType.id,
                year: currentYear
              }
            },
            create: {
              companyMemberId: prevBalance.companyMemberId,
              leaveTypeId: leaveType.id,
              year: currentYear,
              balance: carryForwardAmount
            },
            update: {
              balance: { increment: carryForwardAmount }
            }
          });
        }

        // Reset previous year balance to 0 (or remove if preferred)
        await this.prisma.leaveBalance.update({
          where: { id: prevBalance.id },
          data: { balance: 0 }
        });
      }
    }
  }
}