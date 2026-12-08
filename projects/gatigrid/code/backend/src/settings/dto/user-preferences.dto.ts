import { IsString, IsOptional, IsObject, IsIn, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

class NotificationPreferencesDto {
  @ApiPropertyOptional({ description: 'Enable email notifications' })
  @IsOptional()
  email?: boolean;

  @ApiPropertyOptional({ description: 'Enable push notifications' })
  @IsOptional()
  push?: boolean;

  @ApiPropertyOptional({ description: 'Enable SMS notifications' })
  @IsOptional()
  sms?: boolean;

  @ApiPropertyOptional({ description: 'Enable leave request notifications' })
  @IsOptional()
  leaveRequests?: boolean;

  @ApiPropertyOptional({ description: 'Enable project update notifications' })
  @IsOptional()
  projectUpdates?: boolean;

  @ApiPropertyOptional({ description: 'Enable attendance reminder notifications' })
  @IsOptional()
  attendanceReminders?: boolean;

  @ApiPropertyOptional({ description: 'Enable holiday notifications' })
  @IsOptional()
  holidayNotifications?: boolean;
}

class DashboardConfigDto {
  @ApiPropertyOptional({ description: 'Dashboard layout preference' })
  @IsOptional()
  @IsString()
  layout?: string;

  @ApiPropertyOptional({ description: 'Dashboard widgets configuration', type: [String] })
  @IsOptional()
  widgets?: string[];

  @ApiPropertyOptional({ description: 'Enable compact mode' })
  @IsOptional()
  compactMode?: boolean;

  @ApiPropertyOptional({ description: 'Show welcome message' })
  @IsOptional()
  showWelcomeMessage?: boolean;
}

class ThemePreferencesDto {
  @ApiPropertyOptional({ description: 'Theme mode (light/dark)', enum: ['light', 'dark'] })
  @IsOptional()
  @IsIn(['light', 'dark'])
  mode?: string;

  @ApiPropertyOptional({ description: 'Primary color for theme' })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiPropertyOptional({ description: 'Font size preference', enum: ['small', 'medium', 'large'] })
  @IsOptional()
  @IsIn(['small', 'medium', 'large'])
  fontSize?: string;

  @ApiPropertyOptional({ description: 'Sidebar collapsed state' })
  @IsOptional()
  sidebarCollapsed?: boolean;
}

export class CreateUserPreferencesDto {
  @ApiProperty({ description: 'User language preference', default: 'en' })
  @IsString()
  language: string;

  @ApiPropertyOptional({ description: 'User timezone preference' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiProperty({ description: 'Date format preference', default: 'YYYY-MM-DD' })
  @IsString()
  dateFormat: string;

  @ApiPropertyOptional({ description: 'Notification preferences' })
  @IsOptional()
  @ValidateNested()
  @Type(() => NotificationPreferencesDto)
  notifications?: NotificationPreferencesDto;

  @ApiPropertyOptional({ description: 'Dashboard configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => DashboardConfigDto)
  dashboard?: DashboardConfigDto;

  @ApiPropertyOptional({ description: 'Theme preferences' })
  @IsOptional()
  @ValidateNested()
  @Type(() => ThemePreferencesDto)
  theme?: ThemePreferencesDto;
}

export class UpdateUserPreferencesDto extends PartialType(CreateUserPreferencesDto) {}

export class UpdateNotificationPreferencesDto {
  @ApiPropertyOptional({ description: 'Email notification settings' })
  @IsOptional()
  @IsObject()
  notifications?: Partial<NotificationPreferencesDto>;
}

export class UpdateDashboardConfigDto {
  @ApiPropertyOptional({ description: 'Dashboard configuration updates' })
  @IsOptional()
  @IsObject()
  dashboard?: Partial<DashboardConfigDto>;
}

export class UpdateThemePreferencesDto {
  @ApiPropertyOptional({ description: 'Theme preference updates' })
  @IsOptional()
  @IsObject()
  theme?: Partial<ThemePreferencesDto>;
}

export class BulkUpdateUserPreferencesDto {
  @ApiPropertyOptional({ description: 'Language preference' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'Timezone preference' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Date format preference' })
  @IsOptional()
  @IsString()
  dateFormat?: string;

  @ApiPropertyOptional({ description: 'Notification preferences' })
  @IsOptional()
  @IsObject()
  notifications?: Partial<NotificationPreferencesDto>;

  @ApiPropertyOptional({ description: 'Dashboard configuration' })
  @IsOptional()
  @IsObject()
  dashboard?: Partial<DashboardConfigDto>;

  @ApiPropertyOptional({ description: 'Theme preferences' })
  @IsOptional()
  @IsObject()
  theme?: Partial<ThemePreferencesDto>;
}