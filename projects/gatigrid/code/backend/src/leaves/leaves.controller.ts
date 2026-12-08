import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { LeavesService } from './leaves.service';
import { LeaveAccrualService } from './leave-accrual.service';
import { LeaveCarryForwardService } from './leave-carry-forward.service';
import { CreateLeaveTypeDto } from './dto/create-leave-type.dto';
import { CreateLeavePolicyDto } from './dto/create-leave-policy.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.gaurd';
import { Roles } from '../common/decorators/roles.decorators';
import { CompanyRole, LeaveStatus } from '@prisma/client';

@Controller('leaves')
@UseGuards(JwtAuthGuard)
export class LeavesController {
  constructor(
    private readonly leavesService: LeavesService,
    private readonly accrualService: LeaveAccrualService,
    private readonly carryForwardService: LeaveCarryForwardService,
  ) {}

  // Leave Type Management (HR/Admin only)
  @Post('types')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async createLeaveType(@Request() req, @Body() dto: CreateLeaveTypeDto) {
    return this.leavesService.createLeaveType(req.user.companyId, dto);
  }

  @Get('types')
  async getLeaveTypes(@Request() req) {
    return this.leavesService.getLeaveTypes(req.user.companyId);
  }

  @Patch('types/:id')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async updateLeaveType(
    @Request() req,
    @Param('id') id: string,
    @Body() dto: Partial<CreateLeaveTypeDto>
  ) {
    return this.leavesService.updateLeaveType(id, req.user.companyId, dto);
  }

  // Leave Policy Management (HR/Admin only)
  @Post('policies')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async createLeavePolicy(@Request() req, @Body() dto: CreateLeavePolicyDto) {
    return this.leavesService.createLeavePolicy(req.user.companyId, dto);
  }

  @Get('policies')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async getLeavePolicies(@Request() req) {
    return this.leavesService.getLeavePolicies(req.user.companyId);
  }

  @Patch('policies/:id')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async updateLeavePolicy(
    @Request() req,
    @Param('id') id: string,
    @Body() dto: Partial<CreateLeavePolicyDto>
  ) {
    return this.leavesService.updateLeavePolicy(id, req.user.companyId, dto);
  }

  // Leave Balance Management
  @Get('balances')
  async getMyLeaveBalances(@Request() req, @Query('year') year?: string) {
    const yearNum = year ? parseInt(year) : undefined;
    return this.leavesService.getLeaveBalances(req.user.memberId, yearNum);
  }

  // Leave Request Management
  @Post('request')
  async applyLeave(@Request() req, @Body() dto: CreateLeaveRequestDto) {
    return this.leavesService.applyLeave(req.user.memberId, dto);
  }

  @Get('my')
  async getMyLeaveRequests(@Request() req) {
    return this.leavesService.getMyLeaveRequests(req.user.memberId);
  }

  @Patch(':id/cancel')
  async cancelLeaveRequest(@Request() req, @Param('id') id: string) {
    return this.leavesService.cancelLeaveRequest(id, req.user.memberId);
  }

  // Approval Management (Manager/HR/Admin only)
  @Get('pending')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
  async getPendingApprovals(@Request() req) {
    return this.leavesService.getPendingApprovals(req.user.memberId);
  }

  @Patch(':id/approve')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
  async approveLeave(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { note?: string }
  ) {
    return this.leavesService.approveLeave(id, req.user.memberId, body.note);
  }

  @Patch(':id/reject')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
  async rejectLeave(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { note?: string }
  ) {
    return this.leavesService.rejectLeave(id, req.user.memberId, body.note);
  }

  // Audit Trail (HR/Admin only)
  @Get(':id/audit')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async getAuditTrail(@Param('id') id: string) {
    return this.leavesService.getAuditTrail(id);
  }

  // Accrual Management (Admin only)
  @Post('accrual/process')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.ADMIN)
  async processAccrual(
    @Body() body: { month: number; year: number }
  ) {
    if (!body.month || !body.year) {
      throw new BadRequestException('Month and year are required');
    }
    
    if (body.month < 1 || body.month > 12) {
      throw new BadRequestException('Month must be between 1 and 12');
    }

    await this.accrualService.processAccrualForMonth(body.month, body.year);
    return { message: `Accrual processing completed for ${body.month}/${body.year}` };
  }

  // Holiday Integration
  @Get('calculate-days')
  async calculateLeaveDaysPreview(
    @Request() req,
    @Query('fromDate') fromDate: string,
    @Query('toDate') toDate: string
  ) {
    if (!fromDate || !toDate) {
      throw new BadRequestException('fromDate and toDate are required');
    }
    
    return this.leavesService.calculateLeaveDaysPreview(
      req.user.memberId,
      fromDate,
      toDate
    );
  }

  @Get('holidays')
  async getHolidaysInRange(
    @Request() req,
    @Query('fromDate') fromDate: string,
    @Query('toDate') toDate: string
  ) {
    if (!fromDate || !toDate) {
      throw new BadRequestException('fromDate and toDate are required');
    }
    
    return this.leavesService.getHolidaysInRange(
      req.user.companyId,
      new Date(fromDate),
      new Date(toDate)
    );
  }

  // Team Leave Management (Manager/HR/Admin only)
  @Get('team')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
  async getTeamLeaves(
    @Request() req,
    @Query('status') status?: LeaveStatus,
    @Query('leaveTypeId') leaveTypeId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.leavesService.getTeamLeaves(req.user.memberId, {
      status,
      leaveTypeId,
      fromDate,
      toDate,
    });
  }

  @Get('team/calendar')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN)
  async getTeamLeaveCalendar(
    @Request() req,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    if (!month || !year) {
      throw new BadRequestException('Month and year are required');
    }

    const monthNum = parseInt(month);
    const yearNum = parseInt(year);

    if (monthNum < 1 || monthNum > 12) {
      throw new BadRequestException('Month must be between 1 and 12');
    }

    return this.leavesService.getTeamLeaveCalendar(req.user.memberId, monthNum, yearNum);
  }

  // Company-wide Leave Management (HR/Admin only)
  @Get('company')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async getCompanyLeaves(
    @Request() req,
    @Query('employeeId') employeeId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('status') status?: LeaveStatus,
    @Query('leaveTypeId') leaveTypeId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.leavesService.getCompanyLeaves(req.user.companyId, {
      employeeId,
      departmentId,
      status,
      leaveTypeId,
      fromDate,
      toDate,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  // Carry Forward Management (Admin only)
  @Post('carry-forward')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.ADMIN)
  async executeCarryForward(@Body() body: { fromYear: number }) {
    if (!body.fromYear) {
      throw new BadRequestException('fromYear is required');
    }

    await this.carryForwardService.executeYearEndCarryForward(body.fromYear);
    return { message: `Carry forward completed from ${body.fromYear} to ${body.fromYear + 1}` };
  }

  // Carry Forward Settings (HR/Admin only)
  @Get('carry-forward/settings')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async getCarryForwardSettings(@Request() req) {
    return this.leavesService.getCarryForwardSettings(req.user.companyId);
  }

  @Post('carry-forward/settings')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async saveCarryForwardSettings(
    @Request() req,
    @Body() body: { executionDate: string }
  ) {
    if (!body.executionDate) {
      throw new BadRequestException('executionDate is required');
    }
    return this.leavesService.saveCarryForwardSettings(req.user.companyId, body.executionDate);
  }

  // Balance Initialization (HR/Admin only)
  @Post('balances/initialize/:memberId')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async initializeEmployeeBalances(@Param('memberId') memberId: string) {
    await this.leavesService.initializeEmployeeBalances(memberId);
    return { message: 'Employee leave balances initialized successfully' };
  }

  @Post('balances/initialize-all')
  @UseGuards(RolesGuard)
  @Roles(CompanyRole.HR, CompanyRole.ADMIN)
  async initializeAllEmployeeBalances(@Request() req) {
    const result = await this.leavesService.initializeAllEmployeeBalances(req.user.companyId);
    return { 
      message: 'All employee leave balances initialized successfully',
      ...result
    };
  }
}
