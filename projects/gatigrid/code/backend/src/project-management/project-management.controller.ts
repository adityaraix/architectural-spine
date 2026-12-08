import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ProjectManagementService } from './project-management.service';
import { Roles } from 'src/common/decorators/roles.decorators';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AssignMembersDto } from './dto/assign-members.dto';
import { ResponseDto } from './dto/response.dto';
import { CreateDailyUpdateDto } from './dto/create-daily-update.dto';
import { UpdateDailyUpdateDto } from './dto/update-daily-update.dto';
import { CreateProjectResourcesDto } from './dto/create-project-resources.dto';
import { UpdateProjectResourcesDto } from './dto/update-project-resources.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CompanyRole } from '@prisma/client';
import { RolesGuard } from 'src/common/guards/roles.gaurd';
import { RemoveMemberDto } from './dto/reomove-member.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('project-management')
export class ProjectManagementController {
  constructor(private readonly service: ProjectManagementService) {}

  // ================= MANAGER / ADMIN =================

  @Post('project')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  create(@Req() req, @Body() dto: CreateProjectDto) {
    return this.service.createProject(req.user.userId, dto);
  }

  @Get('project')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  getAll(@Req() req) {
    return this.service.getAllProject(req.user.userId);
  }

  @Get('project/:id')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  getById(@Req() req, @Param('id') id: string) {
    return this.service.getProjectById(req.user.userId, id);
  }

  @Patch('project/:id')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  update(@Req() req, @Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.service.updateProject(req.user.userId, id, dto);
  }

  @Delete('project/:id')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  delete(@Req() req, @Param('id') id: string) {
    return this.service.deleteProject(req.user.userId, id);
  }

  @Patch('project/:id/assign')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  assignMember(@Req() req, @Param('id') id: string, @Body() dto : AssignMembersDto) {
    return this.service.assignMembers(req.user.userId, id,dto);
  }

  @Patch('project/:id/remove')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  deleteMember(@Req() req, @Param('id') id: string, @Body() dto : RemoveMemberDto) {
    return this.service.removeMembers(req.user.userId, id,dto);
  }


  // ================= PROJECT MANAGER =================

  @Get('pm')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  pmProjects(@Req() req:any) {
    return this.service.pmProjects(req.user.userId);
  }

  @Get('pm/:id')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  pmProjectById(@Req() req, @Param('id') id: string) {
    return this.service.pmProjectById(req.user.userId, id);
  }

  @Post('pm/:id/respond')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  pmRespond(@Req() req, @Param('id') id: string, @Body() dto: ResponseDto) {
    return this.service.pmResponse(req.user.userId, id, dto);
  }


  // ================= EMPLOYEE =================

  @Get('employee')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  employeeProjects(@Req() req) {
    return this.service.employeeProjects(req.user.userId);
  }

  @Get('employee/:id')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  employeeProjectById(@Req() req, @Param('id') id: string) {
    return this.service.employeeProjectById(req.user.userId, id);
  }

  @Post('employee/:id/respond')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  employeeRespond(@Req() req, @Param('id') id: string, @Body() dto: ResponseDto) {
    return this.service.employeeResponse(req.user.userId, id, dto);
  }

  @Get('project/:projectId/member/:memberId/responses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  getMemberResponses(@Req() req,@Param('projectId') projectId: string,@Param('memberId') memberId: string) {
    return this.service.getMemberResponses(req.user.userId,projectId,memberId);
  }

  // ================= DAILY UPDATES =================

  @Post('projects/:id/daily-updates')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  createOrUpdateDailyUpdate(
    @Req() req,
    @Param('id') projectId: string,
    @Body() dto: CreateDailyUpdateDto
  ) {
    return this.service.createOrUpdateDailyUpdate(req.user.userId, projectId, dto);
  }

  @Get('projects/:id/daily-updates/me')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  getMyDailyUpdates(
    @Req() req,
    @Param('id') projectId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.service.getMyDailyUpdates(req.user.userId, projectId, startDate, endDate);
  }

  @Get('projects/:id/daily-updates')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  getAllTeamUpdates(
    @Req() req,
    @Param('id') projectId: string,
    @Query('memberId') memberId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.service.getAllTeamUpdates(req.user.userId, projectId, memberId, startDate, endDate);
  }

  @Get('projects/:id/daily-updates/member/:memberId')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN, CompanyRole.EMPLOYEE)
  getMemberDailyUpdates(
    @Req() req,
    @Param('id') projectId: string,
    @Param('memberId') memberId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.service.getMemberUpdates(req.user.userId, projectId, memberId, startDate, endDate);
  }

  @Patch('projects/:id/daily-updates/:updateId')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  updateDailyUpdate(
    @Req() req,
    @Param('id') projectId: string,
    @Param('updateId') updateId: string,
    @Body() dto: UpdateDailyUpdateDto
  ) {
    return this.service.updateDailyUpdate(req.user.userId, projectId, updateId, dto);
  }

  @Delete('projects/:id/daily-updates/:updateId')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  deleteDailyUpdate(
    @Req() req,
    @Param('id') projectId: string,
    @Param('updateId') updateId: string
  ) {
    return this.service.deleteDailyUpdate(req.user.userId, projectId, updateId);
  }

  //---------------------------------------------------------------------------------
  // PROJECT RESOURCES ENDPOINTS
  //---------------------------------------------------------------------------------

  @Get('projects/:id/resources')
  @Roles(CompanyRole.EMPLOYEE, CompanyRole.MANAGER, CompanyRole.ADMIN)
  getProjectResources(
    @Req() req,
    @Param('id') projectId: string
  ) {
    return this.service.getProjectResources(req.user.userId, projectId);
  }

  @Put('projects/:id/resources')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  createOrUpdateProjectResources(
    @Req() req,
    @Param('id') projectId: string,
    @Body() dto: UpdateProjectResourcesDto
  ) {
    return this.service.createOrUpdateProjectResources(req.user.userId, projectId, dto);
  }

  //---------------------------------------------------------------------------------
  // LEAVE CALENDAR ENDPOINTS
  //---------------------------------------------------------------------------------

  @Get('projects/:id/leave-calendar')
  @Roles(CompanyRole.MANAGER, CompanyRole.ADMIN)
  getTeamLeaveCalendar(
    @Req() req,
    @Param('id') projectId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.service.getTeamLeaveCalendar(req.user.userId, projectId, startDate, endDate);
  }


}
