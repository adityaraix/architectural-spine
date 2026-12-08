import { IsString, IsBoolean, IsOptional, IsArray, IsObject, ValidateNested, IsEnum, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

enum NotificationType {
  LEAVE_REQUEST = 'leave_request',
  LEAVE_APPROVAL = 'leave_approval',
  LEAVE_REJECTION = 'leave_rejection',
  PROJECT_ASSIGNMENT = 'project_assignment',
  PROJECT_DEADLINE = 'project_deadline',
  PROJECT_UPDATE = 'project_update',
  ATTENDANCE_LATE = 'attendance_late',
  ATTENDANCE_ABSENT = 'attendance_absent',
  ATTENDANCE_REMINDER = 'attendance_reminder',
  HOLIDAY_ANNOUNCEMENT = 'holiday_announcement',
  COMPANY_ANNOUNCEMENT = 'company_announcement',
  SYSTEM_MAINTENANCE = 'system_maintenance',
}

enum DeliveryMethod {
  EMAIL = 'email',
  PUSH = 'push',
  SMS = 'sms',
  IN_APP = 'in_app',
}

enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

class NotificationRuleDto {
  @ApiProperty({ description: 'Notification type', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Rule name/description' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Whether the rule is enabled' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Delivery methods', enum: DeliveryMethod, isArray: true })
  @IsArray()
  @IsEnum(DeliveryMethod, { each: true })
  deliveryMethods: DeliveryMethod[];

  @ApiProperty({ description: 'Notification priority', enum: NotificationPriority })
  @IsEnum(NotificationPriority)
  priority: NotificationPriority;

  @ApiPropertyOptional({ description: 'Target roles (empty means all roles)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetRoles?: string[];

  @ApiPropertyOptional({ description: 'Target departments (empty means all departments)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetDepartments?: string[];

  @ApiPropertyOptional({ description: 'Notification template' })
  @IsOptional()
  @IsString()
  template?: string;

  @ApiPropertyOptional({ description: 'Delay before sending (in minutes)', minimum: 0, maximum: 1440 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1440)
  delayMinutes?: number;

  @ApiPropertyOptional({ description: 'Additional conditions for triggering' })
  @IsOptional()
  @IsObject()
  conditions?: Record<string, any>;
}

class GlobalNotificationToggleDto {
  @ApiProperty({ description: 'Notification type', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Whether this notification type is globally enabled' })
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional({ description: 'Override user preferences' })
  @IsOptional()
  @IsBoolean()
  overrideUserPreferences?: boolean;
}

class NotificationTemplateDto {
  @ApiProperty({ description: 'Template name/identifier' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Notification type this template applies to', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Email subject template' })
  @IsString()
  emailSubject: string;

  @ApiProperty({ description: 'Email body template (HTML)' })
  @IsString()
  emailBody: string;

  @ApiPropertyOptional({ description: 'Push notification title template' })
  @IsOptional()
  @IsString()
  pushTitle?: string;

  @ApiPropertyOptional({ description: 'Push notification body template' })
  @IsOptional()
  @IsString()
  pushBody?: string;

  @ApiPropertyOptional({ description: 'SMS message template' })
  @IsOptional()
  @IsString()
  smsMessage?: string;

  @ApiPropertyOptional({ description: 'In-app notification template' })
  @IsOptional()
  @IsString()
  inAppMessage?: string;

  @ApiPropertyOptional({ description: 'Available template variables', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  variables?: string[];
}

export class CreateNotificationConfigDto {
  @ApiProperty({ description: 'Notification rules', type: [NotificationRuleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NotificationRuleDto)
  rules: NotificationRuleDto[];

  @ApiProperty({ description: 'Global notification toggles', type: [GlobalNotificationToggleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GlobalNotificationToggleDto)
  globalToggles: GlobalNotificationToggleDto[];

  @ApiPropertyOptional({ description: 'Notification templates', type: [NotificationTemplateDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NotificationTemplateDto)
  templates?: NotificationTemplateDto[];

  @ApiPropertyOptional({ description: 'Default delivery methods', enum: DeliveryMethod, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(DeliveryMethod, { each: true })
  defaultDeliveryMethods?: DeliveryMethod[];

  @ApiPropertyOptional({ description: 'Quiet hours configuration' })
  @IsOptional()
  @IsObject()
  quietHours?: {
    enabled: boolean;
    startTime: string; // HH:MM format
    endTime: string; // HH:MM format
    timezone: string;
    excludeUrgent: boolean;
  };
}

export class UpdateNotificationConfigDto extends PartialType(CreateNotificationConfigDto) {}

export class AddNotificationRuleDto {
  @ApiProperty({ description: 'Notification rule to add' })
  @ValidateNested()
  @Type(() => NotificationRuleDto)
  rule: NotificationRuleDto;
}

export class UpdateNotificationRuleDto {
  @ApiProperty({ description: 'Rule index to update' })
  @IsNumber()
  @Min(0)
  ruleIndex: number;

  @ApiProperty({ description: 'Updated rule data' })
  @ValidateNested()
  @Type(() => NotificationRuleDto)
  rule: Partial<NotificationRuleDto>;
}

export class UpdateGlobalToggleDto {
  @ApiProperty({ description: 'Notification type', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Whether to enable or disable globally' })
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional({ description: 'Override user preferences' })
  @IsOptional()
  @IsBoolean()
  overrideUserPreferences?: boolean;
}

export class AddNotificationTemplateDto {
  @ApiProperty({ description: 'Notification template to add' })
  @ValidateNested()
  @Type(() => NotificationTemplateDto)
  template: NotificationTemplateDto;
}

export class TestNotificationDto {
  @ApiProperty({ description: 'Notification type to test', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Test recipient user ID' })
  @IsString()
  recipientUserId: string;

  @ApiPropertyOptional({ description: 'Test data for template variables' })
  @IsOptional()
  @IsObject()
  testData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Delivery methods to test', enum: DeliveryMethod, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(DeliveryMethod, { each: true })
  deliveryMethods?: DeliveryMethod[];
}

// Export enums for use in other files
export { NotificationType, DeliveryMethod, NotificationPriority };