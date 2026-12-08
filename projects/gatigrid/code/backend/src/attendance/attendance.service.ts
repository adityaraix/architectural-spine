import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, RecordStatus, SessionType } from '@prisma/client';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { AttendanceResponse } from './interfaces/attendanceResponse.interface';

@Injectable()
export class AttendanceService {

     constructor(private readonly prisma: PrismaService){}

      @Cron("5 0 * * *")
      async markHolidays() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const day = today.getDay(); // 0 = Sunday, 6 = Saturday
        const isWeekend = day === 0 || day === 6;

        const companies = await this.prisma.company.findMany({
          where: { status: RecordStatus.ACTIVE },
        });

        for (const company of companies) {
          const companyHoliday = await this.prisma.companyHoliday.findFirst({
            where: {
              companyId: company.id,
              date: today,
            },
          });

          if (!isWeekend && !companyHoliday) {
            continue;
          }

          const members = await this.prisma.companyMember.findMany({
            where: {
              companyId: company.id,
              status: RecordStatus.ACTIVE,
            },
          });

          for (const member of members) {
            const exists = await this.prisma.dailyAttendance.findFirst({
              where: {
                companyMemberId: member.id,
                date: today,
              },
            });

            if (!exists) {
              await this.prisma.dailyAttendance.create({
                data: {
                  companyId: company.id,
                  companyMemberId: member.id,
                  date: today,
                  firstCheckIn: today, 
                  isLate: false,
                  status: AttendanceStatus.HOLIDAY,
                  grossHours: 0,
                  effectiveHours: 0,
                  breakHours: 0,
                  totalSessions: 0,
                },
              });
            }
          }
        }
      }

      // Manual trigger to mark all existing holidays (for initial setup or catch-up)
      async markAllExistingHolidays() {
        const companies = await this.prisma.company.findMany({
          where: { status: RecordStatus.ACTIVE },
        });
        
        for (const company of companies) {
          // Get ALL holidays for this company (past, present, future)
          const holidays = await this.prisma.companyHoliday.findMany({
            where: {
              companyId: company.id
            }
          });
          
          if (holidays.length === 0) continue;
          
          const members = await this.prisma.companyMember.findMany({
            where: {
              companyId: company.id,
              status: RecordStatus.ACTIVE
            }
          });
          
          // Mark each holiday for each member
          for (const holiday of holidays) {
            for (const member of members) {
              const exists = await this.prisma.dailyAttendance.findFirst({
                where: {
                  companyMemberId: member.id,
                  date: holiday.date
                }
              });
              
              if (!exists) {
                await this.prisma.dailyAttendance.create({
                  data: {
                    companyId: company.id,
                    companyMemberId: member.id,
                    date: holiday.date,
                    firstCheckIn: holiday.date,
                    isLate: false,
                    status: AttendanceStatus.HOLIDAY,
                    grossHours: 0,
                    effectiveHours: 0,
                    breakHours: 0,
                    totalSessions: 0
                  }
                });
              }
            }
          }
        }
      }

      // Pre-mark all holidays for the current and next month
      @Cron('0 1 1 * *') // Run at 1 AM on the 1st of each month
      async preMarkMonthlyHolidays() {
        const today = new Date();
        
        // Mark holidays for current month and next month
        for (let monthOffset = 0; monthOffset <= 1; monthOffset++) {
          const targetDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
          const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
          const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);
          
          const companies = await this.prisma.company.findMany({
            where: { status: RecordStatus.ACTIVE },
          });
          
          for (const company of companies) {
            // Get all holidays for this month
            const holidays = await this.prisma.companyHoliday.findMany({
              where: {
                companyId: company.id,
                date: {
                  gte: startOfMonth,
                  lte: endOfMonth
                }
              }
            });
            
            if (holidays.length === 0) continue;
            
            const members = await this.prisma.companyMember.findMany({
              where: {
                companyId: company.id,
                status: RecordStatus.ACTIVE
              }
            });
            
            // Mark each holiday for each member
            for (const holiday of holidays) {
              for (const member of members) {
                const exists = await this.prisma.dailyAttendance.findFirst({
                  where: {
                    companyMemberId: member.id,
                    date: holiday.date
                  }
                });
                
                if (!exists) {
                  await this.prisma.dailyAttendance.create({
                    data: {
                      companyId: company.id,
                      companyMemberId: member.id,
                      date: holiday.date,
                      firstCheckIn: holiday.date,
                      isLate: false,
                      status: AttendanceStatus.HOLIDAY,
                      grossHours: 0,
                      effectiveHours: 0,
                      breakHours: 0,
                      totalSessions: 0
                    }
                  });
                }
              }
            }
          }
        }
      }

      @Cron('59 23 * * *')
      async autoMarkAbsent() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const members = await this.prisma.companyMember.findMany({
          where: { status: RecordStatus.ACTIVE },
        });

        for (const member of members) {
          const attendance = await this.prisma.dailyAttendance.findFirst({
            where: {
              companyMemberId: member.id,
              date: today,
            },
          });

          if (!attendance) {
            await this.prisma.dailyAttendance.create({
              data: {
                companyId: member.companyId,
                companyMemberId: member.id,
                date: today,
                firstCheckIn: today,
                isLate: false,
                status: AttendanceStatus.ABSENT,
              },
            });
          }
        }
      }

      // Enhanced Methods for Multiple Sessions

      // Start a new session (check-in)
      async startSession(userId: string, sessionType: SessionType = SessionType.WORK, notes?: string) {
        const member = await this.prisma.companyMember.findFirst({
          where: { userId, status: RecordStatus.ACTIVE },
          include: { user: true }
        });

        if (!member) {
          throw new BadRequestException('Company member not found');
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const now = new Date();

        // Check if there's an active session
        const activeSession = await this.prisma.attendanceSession.findFirst({
          where: {
            companyMemberId: member.id,
            date: today,
            checkOutTime: null,
          },
          orderBy: { checkInTime: 'desc' }
        });

        if (activeSession) {
          throw new BadRequestException('You have an active session. Please end it before starting a new one.');
        }

        // Create new session
        const session = await this.prisma.attendanceSession.create({
          data: {
            companyId: member.companyId,
            companyMemberId: member.id,
            date: today,
            checkInTime: now,
            sessionType,
            notes,
            isLate: sessionType === SessionType.WORK && this.isLateCheckIn(now),
          },
        });

        // Update or create daily attendance summary
        await this.updateDailyAttendance(member.id, member.companyId, today);

        return {
          message: `${sessionType.toLowerCase()} session started successfully`,
          data: {
            id: session.id,
            sessionType: session.sessionType,
            checkInTime: session.checkInTime,
            isLate: session.isLate,
            employee: {
              name: `${member.user.firstName} ${member.user.lastName}`,
              email: member.user.email
            }
          }
        };
      }

      // End current session (check-out)
      async endSession(userId: string, notes?: string) {
        const member = await this.prisma.companyMember.findFirst({
          where: { userId, status: RecordStatus.ACTIVE },
          include: { user: true }
        });

        if (!member) {
          throw new BadRequestException('Company member not found');
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const now = new Date();

        // Find active session
        const activeSession = await this.prisma.attendanceSession.findFirst({
          where: {
            companyMemberId: member.id,
            date: today,
            checkOutTime: null,
          },
          orderBy: { checkInTime: 'desc' }
        });

        if (!activeSession) {
          throw new BadRequestException('No active session found');
        }

        // Update session with check-out time
        const updatedSession = await this.prisma.attendanceSession.update({
          where: { id: activeSession.id },
          data: {
            checkOutTime: now,
            notes: notes || activeSession.notes,
          },
        });

        // Update daily attendance summary
        await this.updateDailyAttendance(member.id, member.companyId, today);

        const sessionDuration = this.calculateHours(activeSession.checkInTime, now);

        return {
          message: `${activeSession.sessionType.toLowerCase()} session ended successfully`,
          data: {
            id: updatedSession.id,
            sessionType: updatedSession.sessionType,
            checkInTime: updatedSession.checkInTime,
            checkOutTime: updatedSession.checkOutTime,
            duration: sessionDuration,
            employee: {
              name: `${member.user.firstName} ${member.user.lastName}`,
              email: member.user.email
            }
          }
        };
      }

      // Get current session status
      async getCurrentStatus(userId: string) {
        const member = await this.prisma.companyMember.findFirst({
          where: { userId, status: RecordStatus.ACTIVE }
        });

        if (!member) {
          throw new BadRequestException('Company member not found');
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get active session
        const activeSession = await this.prisma.attendanceSession.findFirst({
          where: {
            companyMemberId: member.id,
            date: today,
            checkOutTime: null,
          },
          orderBy: { checkInTime: 'desc' }
        });

        // Get today's sessions
        const todaySessions = await this.prisma.attendanceSession.findMany({
          where: {
            companyMemberId: member.id,
            date: today,
          },
          orderBy: { checkInTime: 'asc' }
        });

        // Get daily summary
        const dailySummary = await this.prisma.dailyAttendance.findFirst({
          where: {
            companyMemberId: member.id,
            date: today,
          }
        });

        return {
          hasActiveSession: !!activeSession,
          activeSession: activeSession ? {
            id: activeSession.id,
            sessionType: activeSession.sessionType,
            checkInTime: activeSession.checkInTime,
            duration: this.calculateHours(activeSession.checkInTime, new Date()),
          } : null,
          todaySessions: todaySessions.map(session => ({
            id: session.id,
            sessionType: session.sessionType,
            checkInTime: session.checkInTime,
            checkOutTime: session.checkOutTime,
            duration: session.checkOutTime 
              ? this.calculateHours(session.checkInTime, session.checkOutTime)
              : null,
            isActive: !session.checkOutTime,
          })),
          dailySummary: dailySummary ? {
            totalSessions: dailySummary.totalSessions,
            grossHours: dailySummary.grossHours,
            effectiveHours: dailySummary.effectiveHours,
            breakHours: dailySummary.breakHours,
            firstCheckIn: dailySummary.firstCheckIn,
            lastCheckOut: dailySummary.lastCheckOut,
          } : null,
        };
      }

      // Legacy compatibility methods (map to new system)
      async checkIn(userId: string) {
        return this.startSession(userId, SessionType.WORK);
      }

      async checkOut(userId: string) {
        return this.endSession(userId);
      }

      async getMyAttendance(userId: string, month?: number, year?: number) {
        const member = await this.prisma.companyMember.findFirst({
          where: { userId, status: RecordStatus.ACTIVE }
        });

        if (!member) {
          throw new BadRequestException('Company member not found');
        }

        const now = new Date();
        const targetMonth = month || now.getMonth() + 1;
        const targetYear = year || now.getFullYear();

        const startDate = new Date(targetYear, targetMonth - 1, 1);
        const endDate = new Date(targetYear, targetMonth, 0);

        // Get daily summaries
        const dailyRecords = await this.prisma.dailyAttendance.findMany({
          where: {
            companyMemberId: member.id,
            date: {
              gte: startDate,
              lte: endDate
            }
          },
          orderBy: { date: 'desc' }
        });

        // Get holidays for the month to include holiday names
        const holidays = await this.prisma.companyHoliday.findMany({
          where: {
            companyId: member.companyId,
            date: {
              gte: startDate,
              lte: endDate
            }
          }
        });

        // Create a map of date -> holiday name
        const holidayMap = holidays.reduce((acc, holiday) => {
          const dateKey = holiday.date.toISOString().split('T')[0];
          acc[dateKey] = holiday.name;
          return acc;
        }, {} as Record<string, string>);

        // Get all sessions for the month
        const sessions = await this.prisma.attendanceSession.findMany({
          where: {
            companyMemberId: member.id,
            date: {
              gte: startDate,
              lte: endDate
            }
          },
          orderBy: [{ date: 'desc' }, { checkInTime: 'asc' }]
        });

        // Group sessions by date
        const sessionsByDate = sessions.reduce((acc, session) => {
          const dateKey = session.date.toISOString().split('T')[0];
          if (!acc[dateKey]) acc[dateKey] = [];
          acc[dateKey].push(session);
          return acc;
        }, {} as Record<string, typeof sessions>);

        // Create a map of existing attendance records by date
        const recordsByDate = dailyRecords.reduce((acc, record) => {
          const dateKey = record.date.toISOString().split('T')[0];
          acc[dateKey] = record;
          return acc;
        }, {} as Record<string, typeof dailyRecords[0]>);

        // Build attendance data including holidays that don't have attendance records yet
        const attendanceData: any[] = [];
        
        // First, add all existing attendance records
        for (const record of dailyRecords) {
          const dateKey = record.date.toISOString().split('T')[0];
          attendanceData.push({
            id: record.id,
            date: record.date,
            checkInTime: record.firstCheckIn,
            checkOutTime: record.lastCheckOut,
            status: record.status,
            isLate: record.isLate,
            workingHours: record.effectiveHours.toFixed(2),
            grossHours: record.grossHours,
            effectiveHours: record.effectiveHours,
            breakHours: record.breakHours,
            totalSessions: record.totalSessions,
            sessions: sessionsByDate[dateKey] || [],
            holidayName: record.status === 'HOLIDAY' ? holidayMap[dateKey] : undefined,
          });
        }

        // Then, add holidays that don't have attendance records yet
        for (const holiday of holidays) {
          const dateKey = holiday.date.toISOString().split('T')[0];
          if (!recordsByDate[dateKey]) {
            // This holiday doesn't have an attendance record yet, add it
            attendanceData.push({
              id: `holiday-${holiday.id}`,
              date: holiday.date,
              checkInTime: undefined,
              checkOutTime: undefined,
              status: 'HOLIDAY' as AttendanceStatus,
              isLate: false,
              workingHours: '0.00',
              grossHours: 0,
              effectiveHours: 0,
              breakHours: 0,
              totalSessions: 0,
              sessions: [],
              holidayName: holiday.name,
            });
          }
        }

        // Sort by date descending
        attendanceData.sort((a, b) => b.date.getTime() - a.date.getTime());

        // Calculate summary (now including holidays without attendance records)
        const allRecordsForSummary = [
          ...dailyRecords,
          ...holidays
            .filter(h => {
              const dateKey = h.date.toISOString().split('T')[0];
              return !recordsByDate[dateKey];
            })
            .map(h => ({
              status: AttendanceStatus.HOLIDAY,
              isLate: false,
              effectiveHours: 0,
              grossHours: 0,
              breakHours: 0,
            }))
        ];

        const summary = {
          totalDays: allRecordsForSummary.length,
          presentDays: allRecordsForSummary.filter((r: any) => r.status === AttendanceStatus.PRESENT).length,
          absentDays: allRecordsForSummary.filter((r: any) => r.status === AttendanceStatus.ABSENT).length,
          lateDays: allRecordsForSummary.filter((r: any) => r.isLate).length,
          holidayDays: allRecordsForSummary.filter((r: any) => r.status === AttendanceStatus.HOLIDAY).length,
          leaveDays: allRecordsForSummary.filter((r: any) => r.status === AttendanceStatus.LEAVE).length,
          totalEffectiveHours: allRecordsForSummary.reduce((sum: number, r: any) => sum + (r.effectiveHours || 0), 0),
          totalGrossHours: allRecordsForSummary.reduce((sum: number, r: any) => sum + (r.grossHours || 0), 0),
          totalBreakHours: allRecordsForSummary.reduce((sum: number, r: any) => sum + (r.breakHours || 0), 0),
          averageEffectiveHours: allRecordsForSummary.length > 0 
            ? dailyRecords.reduce((sum, r) => sum + r.effectiveHours, 0) / dailyRecords.length 
            : 0,
        };

        return {
          attendance: attendanceData,
          summary,
          month: targetMonth,
          year: targetYear
        };
      }

      async getTeamAttendance(managerId: string, date?: string) {
        const manager = await this.prisma.companyMember.findFirst({
          where: { id: managerId, status: RecordStatus.ACTIVE }
        });

        if (!manager) {
          throw new BadRequestException('Manager not found');
        }

        // Get team members
        const teamMembers = await this.prisma.companyMember.findMany({
          where: {
            managerId: managerId,
            status: RecordStatus.ACTIVE
          },
          include: { user: true }
        });

        const targetDate = date ? new Date(date) : new Date();
        targetDate.setHours(0, 0, 0, 0);

        const attendanceRecords = await this.prisma.dailyAttendance.findMany({
          where: {
            companyMemberId: { in: teamMembers.map(m => m.id) },
            date: targetDate
          },
          include: {
            member: {
              include: { user: true }
            }
          }
        });

        const teamAttendance = teamMembers.map(member => {
          const attendance = attendanceRecords.find(a => a.companyMemberId === member.id);
          
          return {
            memberId: member.id,
            employee: {
              name: `${member.user.firstName} ${member.user.lastName}`,
              email: member.user.email,
              jobTitle: member.jobTitle
            },
            attendance: attendance ? {
              checkInTime: attendance.firstCheckIn,
              checkOutTime: attendance.lastCheckOut,
              status: attendance.status,
              isLate: attendance.isLate,
              workingHours: attendance.effectiveHours.toFixed(2),
              grossHours: attendance.grossHours,
              effectiveHours: attendance.effectiveHours,
              breakHours: attendance.breakHours,
              totalSessions: attendance.totalSessions,
            } : null
          };
        });

        return {
          date: targetDate,
          teamAttendance,
          summary: {
            totalMembers: teamMembers.length,
            present: attendanceRecords.filter(a => a.status === AttendanceStatus.PRESENT).length,
            absent: teamMembers.length - attendanceRecords.length,
            late: attendanceRecords.filter(a => a.isLate).length
          }
        };
      }

      async getAllAttendance(companyId: string, date?: string, userId?: string) {
        const targetDate = date ? new Date(date) : new Date();
        targetDate.setHours(0, 0, 0, 0);

        const whereClause: any = {
          companyId,
          date: targetDate
        };

        if (userId) {
          const member = await this.prisma.companyMember.findFirst({
            where: { userId, companyId }
          });
          if (member) {
            whereClause.companyMemberId = member.id;
          }
        }

        const attendanceRecords = await this.prisma.dailyAttendance.findMany({
          where: whereClause,
          include: {
            member: {
              include: { 
                user: true,
                department: true
              }
            }
          },
          orderBy: { firstCheckIn: 'asc' }
        });

        const allMembers = await this.prisma.companyMember.findMany({
          where: {
            companyId,
            status: RecordStatus.ACTIVE,
            ...(userId ? { userId } : {})
          },
          include: { 
            user: true,
            department: true
          }
        });

        const attendanceData = allMembers.map(member => {
          const attendance = attendanceRecords.find(a => a.companyMemberId === member.id);
          
          return {
            memberId: member.id,
            employee: {
              name: `${member.user.firstName} ${member.user.lastName}`,
              email: member.user.email,
              jobTitle: member.jobTitle,
              department: member.department?.name
            },
            attendance: attendance ? {
              checkInTime: attendance.firstCheckIn,
              checkOutTime: attendance.lastCheckOut,
              status: attendance.status,
              isLate: attendance.isLate,
              workingHours: attendance.effectiveHours.toFixed(2),
              grossHours: attendance.grossHours,
              effectiveHours: attendance.effectiveHours,
              breakHours: attendance.breakHours,
              totalSessions: attendance.totalSessions,
            } : {
              status: AttendanceStatus.ABSENT,
              checkInTime: null,
              checkOutTime: null,
              isLate: false,
              workingHours: null,
              grossHours: 0,
              effectiveHours: 0,
              breakHours: 0,
              totalSessions: 0,
            }
          };
        });

        return {
          date: targetDate,
          attendance: attendanceData,
          summary: {
            totalEmployees: allMembers.length,
            present: attendanceRecords.filter(a => a.status === AttendanceStatus.PRESENT).length,
            absent: allMembers.length - attendanceRecords.length,
            late: attendanceRecords.filter(a => a.isLate).length,
            onLeave: attendanceRecords.filter(a => a.status === AttendanceStatus.LEAVE).length
          }
        };
      }

      // Private helper methods
      private async updateDailyAttendance(memberId: string, companyId: string, date: Date) {
        const sessions = await this.prisma.attendanceSession.findMany({
          where: {
            companyMemberId: memberId,
            date: date,
          },
          orderBy: { checkInTime: 'asc' }
        });

        if (sessions.length === 0) return;

        const completedSessions = sessions.filter(s => s.checkOutTime);
        const workSessions = sessions.filter(s => s.sessionType === SessionType.WORK);
        const breakSessions = sessions.filter(s => s.sessionType !== SessionType.WORK);

        const firstCheckIn = sessions[0].checkInTime;
        const lastCheckOut = sessions
          .filter(s => s.checkOutTime)
          .sort((a, b) => b.checkOutTime!.getTime() - a.checkOutTime!.getTime())[0]?.checkOutTime;

        // Calculate hours
        const effectiveHours = completedSessions
          .filter(s => s.sessionType === SessionType.WORK)
          .reduce((sum, s) => sum + this.calculateHours(s.checkInTime, s.checkOutTime!), 0);

        const breakHours = completedSessions
          .filter(s => s.sessionType !== SessionType.WORK)
          .reduce((sum, s) => sum + this.calculateHours(s.checkInTime, s.checkOutTime!), 0);

        const grossHours = lastCheckOut 
          ? this.calculateHours(firstCheckIn, lastCheckOut)
          : 0;

        const isLate = workSessions.some(s => s.isLate);

        await this.prisma.dailyAttendance.upsert({
          where: {
            companyMemberId_date: {
              companyMemberId: memberId,
              date: date,
            }
          },
          update: {
            firstCheckIn,
            lastCheckOut,
            totalSessions: sessions.length,
            grossHours,
            effectiveHours,
            breakHours,
            isLate,
            status: AttendanceStatus.PRESENT,
          },
          create: {
            companyId,
            companyMemberId: memberId,
            date,
            firstCheckIn,
            lastCheckOut,
            totalSessions: sessions.length,
            grossHours,
            effectiveHours,
            breakHours,
            isLate,
            status: AttendanceStatus.PRESENT,
          },
        });
      }

      private isLateCheckIn(checkInTime: Date): boolean {
        const lateTime = new Date(checkInTime);
        lateTime.setHours(9, 30, 0, 0); // 9:30 AM
        return checkInTime > lateTime;
      }

      // Mark leave days in attendance when leave is approved
      async markLeaveInAttendance(leaveRequestId: string) {
        const leaveRequest = await this.prisma.leaveRequest.findUnique({
          where: { id: leaveRequestId },
          include: { 
            member: true,
            leaveType: true
          }
        });
        
        if (!leaveRequest) {
          throw new NotFoundException('Leave request not found');
        }
        
        // Only mark if leave is approved
        if (leaveRequest.status !== 'APPROVED') {
          return;
        }
        
        // Get all dates in the leave range
        const currentDate = new Date(leaveRequest.fromDate);
        const endDate = new Date(leaveRequest.toDate);
        
        while (currentDate <= endDate) {
          const dateToMark = new Date(currentDate);
          dateToMark.setHours(0, 0, 0, 0);
          
          const dayOfWeek = dateToMark.getDay();
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
          
          // Skip weekends (optional - depends on your policy)
          if (!isWeekend) {
            // Check if it's a holiday
            const isHoliday = await this.prisma.companyHoliday.findFirst({
              where: {
                companyId: leaveRequest.member.companyId,
                date: dateToMark
              }
            });
            
            // Only mark if it's not a holiday (leave doesn't consume holiday days)
            if (!isHoliday) {
              // Create or update attendance record
              await this.prisma.dailyAttendance.upsert({
                where: {
                  companyMemberId_date: {
                    companyMemberId: leaveRequest.companyMemberId,
                    date: dateToMark
                  }
                },
                create: {
                  companyId: leaveRequest.member.companyId,
                  companyMemberId: leaveRequest.companyMemberId,
                  date: dateToMark,
                  firstCheckIn: dateToMark,
                  isLate: false,
                  status: AttendanceStatus.LEAVE,
                  grossHours: 0,
                  effectiveHours: 0,
                  breakHours: 0,
                  totalSessions: 0
                },
                update: {
                  status: AttendanceStatus.LEAVE
                }
              });
            }
          }
          
          // Move to next day
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }

      // Get employees on leave for a specific date
      async getEmployeesOnLeave(companyId: string, dateStr?: string) {
        const targetDate = dateStr ? new Date(dateStr) : new Date();
        targetDate.setHours(0, 0, 0, 0);
        
        // Get all employees on leave for this date
        const onLeave = await this.prisma.dailyAttendance.findMany({
          where: {
            companyId: companyId,
            date: targetDate,
            status: AttendanceStatus.LEAVE
          },
          include: {
            member: {
              include: {
                user: true,
                department: true
              }
            }
          }
        });
        
        return onLeave.map(record => ({
          id: record.member.id,
          name: `${record.member.user.firstName} ${record.member.user.lastName}`,
          email: record.member.user.email,
          jobTitle: record.member.jobTitle,
          departmentName: record.member.department?.name
        }));
      }

      private calculateHours(start: Date, end: Date): number {
        const diffMs = end.getTime() - start.getTime();
        return diffMs / (1000 * 60 * 60); // Convert to hours
      }

      private calculateWorkingHours(checkIn: Date, checkOut: Date): string {
        const diffMs = checkOut.getTime() - checkIn.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);
        return diffHours.toFixed(2);
      }
}
