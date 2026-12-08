import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { AttendanceStatus } from '@prisma/client';

@Injectable()
export class LeaveAttendanceIntegrationService {
  private readonly logger = new Logger(LeaveAttendanceIntegrationService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create attendance records for approved leave
   */
  async createAttendanceForLeave(leaveRequestId: string): Promise<void> {
    const leaveRequest = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveRequestId },
      include: {
        member: {
          include: {
            company: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      throw new Error(`Leave request ${leaveRequestId} not found`);
    }

    // Get all dates in the leave range
    const dates = this.getDateRange(leaveRequest.fromDate, leaveRequest.toDate);

    // Get company holidays to exclude them
    const holidays = await this.prisma.companyHoliday.findMany({
      where: {
        companyId: leaveRequest.member.companyId,
        date: {
          in: dates,
        },
      },
      select: { date: true },
    });

    const holidayDates = new Set(holidays.map((h) => h.date.toISOString().split('T')[0]));

    for (const date of dates) {
      const dateStr = date.toISOString().split('T')[0];

      // Skip weekends (Saturday = 6, Sunday = 0)
      const dayOfWeek = date.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        continue;
      }

      // Skip holidays
      if (holidayDates.has(dateStr)) {
        continue;
      }

      // Check if attendance record already exists
      const existing = await this.prisma.dailyAttendance.findUnique({
        where: {
          companyMemberId_date: {
            companyMemberId: leaveRequest.companyMemberId,
            date: date,
          },
        },
      });

      if (existing) {
        // Update existing record
        await this.prisma.dailyAttendance.update({
          where: { id: existing.id },
          data: {
            status: AttendanceStatus.LEAVE,
            leaveRequestId: leaveRequestId,
            firstCheckIn: null,
            lastCheckOut: null,
            totalSessions: 0,
            grossHours: 0,
            effectiveHours: 0,
            breakHours: 0,
          },
        });
      } else {
        // Create new attendance record
        await this.prisma.dailyAttendance.create({
          data: {
            companyId: leaveRequest.member.companyId,
            companyMemberId: leaveRequest.companyMemberId,
            date: date,
            status: AttendanceStatus.LEAVE,
            leaveRequestId: leaveRequestId,
            firstCheckIn: null,
            lastCheckOut: null,
            totalSessions: 0,
            grossHours: 0,
            effectiveHours: 0,
            breakHours: 0,
          },
        });
      }
    }

    this.logger.log(
      `Created attendance records for leave request ${leaveRequestId} (${dates.length} days)`,
    );
  }

  /**
   * Remove attendance records for cancelled/rejected leave
   */
  async removeAttendanceForLeave(leaveRequestId: string): Promise<void> {
    const deletedCount = await this.prisma.dailyAttendance.deleteMany({
      where: {
        leaveRequestId: leaveRequestId,
      },
    });

    this.logger.log(
      `Removed ${deletedCount.count} attendance records for leave request ${leaveRequestId}`,
    );
  }

  /**
   * Update attendance records when leave is modified
   */
  async updateAttendanceForLeave(leaveRequestId: string): Promise<void> {
    // Remove old records
    await this.removeAttendanceForLeave(leaveRequestId);

    // Create new records
    await this.createAttendanceForLeave(leaveRequestId);

    this.logger.log(`Updated attendance records for leave request ${leaveRequestId}`);
  }

  /**
   * Get all dates between start and end (inclusive)
   */
  private getDateRange(startDate: Date, endDate: Date): Date[] {
    const dates: Date[] = [];
    const current = new Date(startDate);
    const end = new Date(endDate);

    // Normalize to start of day
    current.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }
}
