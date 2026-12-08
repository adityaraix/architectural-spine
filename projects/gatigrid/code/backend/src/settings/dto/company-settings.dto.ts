import { IsOptional, IsString, IsObject, IsBoolean, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class WorkingHoursDay {
  @ApiProperty({ example: '09:00' })
  @IsString()
  start: string;

  @ApiProperty({ example: '17:00' })
  @IsString()
  end: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  enabled: boolean;
}

class WorkingHours {
  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  monday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  tuesday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  wednesday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  thursday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  friday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  saturday?: WorkingHoursDay;

  @ApiPropertyOptional({ type: WorkingHoursDay })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursDay)
  sunday?: WorkingHoursDay;
}

export class CreateCompanySettingsDto {
  @ApiPropertyOptional({ type: WorkingHours })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHours)
  workingHours?: WorkingHours;

  @ApiPropertyOptional({ example: 'UTC' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ 
    example: { 
      primaryColor: '#3B82F6', 
      secondaryColor: '#1E40AF', 
      logo: 'logo.png',
      companyName: 'GatiGrid HRMS'
    } 
  })
  @IsOptional()
  @IsObject()
  branding?: any;

  @ApiPropertyOptional({ 
    example: { 
      leaveApprovalRequired: true, 
      attendanceTrackingEnabled: true,
      projectManagementEnabled: true
    } 
  })
  @IsOptional()
  @IsObject()
  policies?: any;

  @ApiPropertyOptional({ 
    example: { 
      dateFormat: 'YYYY-MM-DD', 
      timeFormat: '24h',
      currency: 'USD',
      language: 'en'
    } 
  })
  @IsOptional()
  @IsObject()
  localization?: any;

  @ApiPropertyOptional({ 
    example: { 
      emailEnabled: true, 
      pushEnabled: true,
      smsEnabled: false
    } 
  })
  @IsOptional()
  @IsObject()
  notifications?: any;
}

export class UpdateCompanySettingsDto {
  @ApiPropertyOptional({ type: WorkingHours })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHours)
  workingHours?: WorkingHours;

  @ApiPropertyOptional({ example: 'UTC' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ 
    example: { 
      primaryColor: '#3B82F6', 
      secondaryColor: '#1E40AF', 
      logo: 'logo.png',
      companyName: 'GatiGrid HRMS'
    } 
  })
  @IsOptional()
  @IsObject()
  branding?: any;

  @ApiPropertyOptional({ 
    example: { 
      leaveApprovalRequired: true, 
      attendanceTrackingEnabled: true,
      projectManagementEnabled: true
    } 
  })
  @IsOptional()
  @IsObject()
  policies?: any;

  @ApiPropertyOptional({ 
    example: { 
      dateFormat: 'YYYY-MM-DD', 
      timeFormat: '24h',
      currency: 'USD',
      language: 'en'
    } 
  })
  @IsOptional()
  @IsObject()
  localization?: any;

  @ApiPropertyOptional({ 
    example: { 
      emailEnabled: true, 
      pushEnabled: true,
      smsEnabled: false
    } 
  })
  @IsOptional()
  @IsObject()
  notifications?: any;
}

export class UpdateBrandingDto {
  @ApiPropertyOptional({ example: '#3B82F6' })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiPropertyOptional({ example: '#1E40AF' })
  @IsOptional()
  @IsString()
  secondaryColor?: string;

  @ApiPropertyOptional({ example: 'logo.png' })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ example: 'GatiGrid HRMS' })
  @IsOptional()
  @IsString()
  companyName?: string;
}

export class UpdatePoliciesDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  leaveApprovalRequired?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  attendanceTrackingEnabled?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  projectManagementEnabled?: boolean;
}

export class UpdateLocalizationDto {
  @ApiPropertyOptional({ example: 'YYYY-MM-DD' })
  @IsOptional()
  @IsString()
  dateFormat?: string;

  @ApiPropertyOptional({ example: '24h' })
  @IsOptional()
  @IsString()
  timeFormat?: string;

  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language?: string;
}

export class UpdateNotificationsDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  pushEnabled?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  smsEnabled?: boolean;
}