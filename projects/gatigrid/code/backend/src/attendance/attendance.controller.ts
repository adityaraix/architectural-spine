import { Controller, Get, Param, Post, Query, Req, UseGuards, Body } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { AttendanceService } from './attendance.service';
import { RolesGuard } from 'src/common/guards/roles.gaurd';
import { Roles } from 'src/common/decorators/roles.decorators';
import { CompanyRole, SessionType } from '@prisma/client';

@Controller('attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {

    constructor(private readonly attendanceService : AttendanceService){}

    // Enhanced session-based endpoints
    @Post('start-session')
    startSession(@Req() req: any, @Body() body: { sessionType?: SessionType; notes?: string }) {
        return this.attendanceService.startSession(req.user.userId, body.sessionType, body.notes);
    }

    @Post('end-session')
    endSession(@Req() req: any, @Body() body: { notes?: string }) {
        return this.attendanceService.endSession(req.user.userId, body.notes);
    }

    @Get('current-status')
    getCurrentStatus(@Req() req: any) {
        return this.attendanceService.getCurrentStatus(req.user.userId);
    }

    // Legacy compatibility endpoints (map to new system)
    @Post('check-in')
    checkIn(@Req() req: any){
        return this.attendanceService.checkIn(req.user.userId)
    }

    @Post('check-out')
    checkOut(@Req() req:any){
        return this.attendanceService.checkOut(req.user.userId)
    }

    @Get('my')
    getMyAttendance(@Req() req : any, @Query('month') month?: string, @Query('year') year?: string){
        return this.attendanceService.getMyAttendance(req.user.userId, month ? parseInt(month) : undefined, year ? parseInt(year) : undefined)
    }

    @Get('team')
    @UseGuards(RolesGuard)
    @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
    getTeamAttendance(@Req() req : any, @Query('date') date?: string){
        return this.attendanceService.getTeamAttendance(req.user.memberId, date)
    }

    @Get()
    @UseGuards(RolesGuard)
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    getAllAttendance(@Req() req : any, @Query('date') date?: string, @Query('userId') userId?: string){
        return this.attendanceService.getAllAttendance(req.user.companyId, date, userId)
    }

    @Get('on-leave')
    getEmployeesOnLeave(@Req() req: any, @Query('date') date?: string) {
        return this.attendanceService.getEmployeesOnLeave(req.user.companyId, date);
    }

    @Post('mark-all-holidays')
    @UseGuards(RolesGuard)
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    async markAllHolidays() {
        await this.attendanceService.markAllExistingHolidays();
        return { message: 'All existing holidays have been marked in attendance' };
    }

}
