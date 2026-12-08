import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.gaurd';
import { Roles } from '../common/decorators/roles.decorators';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get general dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getStats(@Request() req: any) {
    const companyId = req.user.companyId;
    return await this.dashboardService.getGeneralStats(companyId);
  }

  @Get('employee')
  @ApiOperation({ summary: 'Get employee dashboard data' })
  @ApiResponse({ status: 200, description: 'Employee dashboard data retrieved successfully' })
  async getEmployeeDashboard(@Request() req: any) {
    const userId = req.user.sub;
    const companyId = req.user.companyId;
    return await this.dashboardService.getEmployeeDashboard(userId, companyId);
  }

  @Get('manager')
  @Roles('MANAGER', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Get manager dashboard data' })
  @ApiResponse({ status: 200, description: 'Manager dashboard data retrieved successfully' })
  async getManagerDashboard(@Request() req: any) {
    const userId = req.user.sub;
    const companyId = req.user.companyId;
    return await this.dashboardService.getManagerDashboard(userId, companyId);
  }

  @Get('hr')
  @Roles('HR', 'ADMIN')
  @ApiOperation({ summary: 'Get HR dashboard data' })
  @ApiResponse({ status: 200, description: 'HR dashboard data retrieved successfully' })
  async getHRDashboard(@Request() req: any) {
    const companyId = req.user.companyId;
    return await this.dashboardService.getHRDashboard(companyId);
  }

  @Get('admin')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get admin dashboard data' })
  @ApiResponse({ status: 200, description: 'Admin dashboard data retrieved successfully' })
  async getAdminDashboard(@Request() req: any) {
    const companyId = req.user.companyId;
    return await this.dashboardService.getAdminDashboard(companyId);
  }

  @Get('team')
  @Roles('MANAGER', 'HR', 'ADMIN')
  @ApiOperation({ summary: 'Get team overview data' })
  @ApiResponse({ status: 200, description: 'Team overview data retrieved successfully' })
  async getTeamOverview(@Request() req: any) {
    const userId = req.user.sub;
    const companyId = req.user.companyId;
    const role = req.user.role;
    
    if (role === 'MANAGER') {
      return await this.dashboardService.getManagerDashboard(userId, companyId);
    } else {
      return await this.dashboardService.getHRDashboard(companyId);
    }
  }
}