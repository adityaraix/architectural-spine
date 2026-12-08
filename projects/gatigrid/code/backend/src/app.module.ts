import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { AuthModule } from './auth/auth.module';
import { CompaniesModule } from './companies/companies.module';
import { DepartmentsModule } from './departments/departments.module';
import { InvitesModule } from './invites/invites.module';
import { EmployeesModule } from './employees/employees.module';
import { LeavesModule } from './leaves/leaves.module';
import { AttendanceModule } from './attendance/attendance.module';
import { CompanyHolidaysModule } from './company-holidays/company-holidays.module';
import { TicketModule } from './ticket/ticket.module';
import { ProjectManagementModule } from './project-management/project-management.module';
import { SettingsModule } from './settings/settings.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),

    AuthModule,
    CompaniesModule,
    DepartmentsModule,
    InvitesModule,
    EmployeesModule,
    LeavesModule,
    AttendanceModule,
    CompanyHolidaysModule,
    TicketModule,
    ProjectManagementModule,
    SettingsModule,
    DashboardModule,
  ],
})
export class AppModule {}
