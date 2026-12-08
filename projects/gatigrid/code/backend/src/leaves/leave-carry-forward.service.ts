import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Injectable()
export class LeaveCarryForwardService {
  private readonly logger = new Logger(LeaveCarryForwardService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Execute year-end carry forward for all companies
   * Should be run via cron job at year end
   */
  async executeYearEndCarryForward(fromYear: number): Promise<void> {
    this.logger.log(`Starting year-end carry forward from ${fromYear} to ${fromYear + 1}`);

    try {
      const companies = await this.prisma.company.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true },
      });

      for (const company of companies) {
        try {
          await this.processCompanyCarryForward(company.id, fromYear);
          this.logger.log(`Completed carry forward for company: ${company.name}`);
        } catch (error) {
          this.logger.error(
            `Failed carry forward for company ${company.name}: ${error.message}`,
            error.stack,
          );
        }
      }

      this.logger.log('Year-end carry forward completed for all companies');
    } catch (error) {
      this.logger.error('Failed to execute year-end carry forward', error.stack);
      throw error;
    }
  }

  /**
   * Process carry forward for a specific company
   */
  async processCompanyCarryForward(companyId: string, fromYear: number): Promise<void> {
    const toYear = fromYear + 1;

    // Get all employees with balances for fromYear
    const balances = await this.prisma.leaveBalance.findMany({
      where: {
        year: fromYear,
        member: {
          companyId,
          status: 'ACTIVE',
        },
      },
      include: {
        leaveType: {
          include: {
            policies: {
              where: {
                effectiveFrom: { lte: new Date(`${toYear}-01-01`) },
                OR: [
                  { effectiveTo: null },
                  { effectiveTo: { gte: new Date(`${toYear}-01-01`) } },
                ],
              },
              orderBy: { effectiveFrom: 'desc' },
              take: 1,
            },
          },
        },
        member: true,
      },
    });

    for (const balance of balances) {
      const policy = balance.leaveType.policies[0];
      if (!policy) {
        this.logger.warn(
          `No active policy found for leave type ${balance.leaveType.name} in company ${companyId}`,
        );
        continue;
      }

      // Calculate carry forward amount
      const carryForwardAmount = this.calculateCarryForwardAmount(
        balance.balance,
        policy.carryForward,
        policy.carryForwardMax,
      );

      if (carryForwardAmount > 0) {
        // Check if balance for next year already exists
        const existingBalance = await this.prisma.leaveBalance.findUnique({
          where: {
            companyMemberId_leaveTypeId_year: {
              companyMemberId: balance.companyMemberId,
              leaveTypeId: balance.leaveTypeId,
              year: toYear,
            },
          },
        });

        if (existingBalance) {
          // Update existing balance
          await this.prisma.leaveBalance.update({
            where: { id: existingBalance.id },
            data: {
              carriedForward: carryForwardAmount,
              balance: existingBalance.balance + carryForwardAmount,
            },
          });
        } else {
          // Create new balance with carried forward amount
          await this.prisma.leaveBalance.create({
            data: {
              companyMemberId: balance.companyMemberId,
              leaveTypeId: balance.leaveTypeId,
              year: toYear,
              balance: carryForwardAmount,
              carriedForward: carryForwardAmount,
            },
          });
        }

        this.logger.log(
          `Carried forward ${carryForwardAmount} days of ${balance.leaveType.name} for ${balance.member.userId} to ${toYear}`,
        );
      }
    }
  }

  /**
   * Calculate carry forward amount based on policy
   */
  private calculateCarryForwardAmount(
    currentBalance: number,
    carryForwardEnabled: boolean,
    carryForwardMax: number,
  ): number {
    if (!carryForwardEnabled || currentBalance <= 0) {
      return 0;
    }

    if (carryForwardMax === 0 || carryForwardMax === null) {
      // No limit, carry forward full balance
      return currentBalance;
    }

    // Apply max limit
    return Math.min(currentBalance, carryForwardMax);
  }
}
