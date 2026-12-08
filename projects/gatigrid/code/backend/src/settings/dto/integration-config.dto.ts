import { IsString, IsBoolean, IsOptional, IsObject, IsEmail, IsUrl, IsNumber, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Email Server Configuration
export class EmailServerConfigDto {
  @ApiProperty({ description: 'SMTP server host' })
  @IsString()
  host: string;

  @ApiProperty({ description: 'SMTP server port' })
  @IsNumber()
  @Min(1)
  @Max(65535)
  port: number;

  @ApiProperty({ description: 'Use secure connection (TLS/SSL)' })
  @IsBoolean()
  secure: boolean;

  @ApiProperty({ description: 'SMTP username' })
  @IsString()
  username: string;

  @ApiProperty({ description: 'SMTP password' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ description: 'From email address' })
  @IsOptional()
  @IsEmail()
  fromEmail?: string;

  @ApiPropertyOptional({ description: 'From name' })
  @IsOptional()
  @IsString()
  fromName?: string;
}

// Calendar Integration Configuration
export class CalendarIntegrationConfigDto {
  @ApiProperty({ description: 'Calendar provider (google, outlook, etc.)' })
  @IsString()
  provider: string;

  @ApiProperty({ description: 'Client ID for OAuth' })
  @IsString()
  clientId: string;

  @ApiProperty({ description: 'Client secret for OAuth' })
  @IsString()
  clientSecret: string;

  @ApiPropertyOptional({ description: 'Redirect URI for OAuth' })
  @IsOptional()
  @IsUrl()
  redirectUri?: string;

  @ApiPropertyOptional({ description: 'Scopes for calendar access' })
  @IsOptional()
  @IsString({ each: true })
  scopes?: string[];
}

// API Key Configuration
export class ApiKeyConfigDto {
  @ApiProperty({ description: 'API key name/identifier' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'API key value' })
  @IsString()
  key: string;

  @ApiPropertyOptional({ description: 'API key description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'API endpoint URL' })
  @IsOptional()
  @IsUrl()
  endpoint?: string;
}

// Webhook Configuration
export class WebhookConfigDto {
  @ApiProperty({ description: 'Webhook name/identifier' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Webhook URL' })
  @IsUrl()
  url: string;

  @ApiPropertyOptional({ description: 'Webhook secret for verification' })
  @IsOptional()
  @IsString()
  secret?: string;

  @ApiPropertyOptional({ description: 'Events to trigger webhook' })
  @IsOptional()
  @IsString({ each: true })
  events?: string[];

  @ApiProperty({ description: 'Whether webhook is active' })
  @IsBoolean()
  active: boolean;
}

// Backup Configuration
export class BackupConfigDto {
  @ApiProperty({ description: 'Backup provider (aws, gcp, azure, etc.)' })
  @IsString()
  provider: string;

  @ApiProperty({ description: 'Backup frequency in hours' })
  @IsNumber()
  @Min(1)
  frequency: number;

  @ApiProperty({ description: 'Retention period in days' })
  @IsNumber()
  @Min(1)
  retentionDays: number;

  @ApiProperty({ description: 'Backup configuration data' })
  @IsObject()
  config: Record<string, any>;

  @ApiProperty({ description: 'Whether backup is enabled' })
  @IsBoolean()
  enabled: boolean;
}

// Create Integration Configuration DTO
export class CreateIntegrationConfigDto {
  @ApiProperty({ description: 'Integration configuration type' })
  @IsString()
  configType: string;

  @ApiProperty({ description: 'Integration configuration data' })
  @IsObject()
  configData: Record<string, any>;

  @ApiPropertyOptional({ description: 'Whether integration is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Update Integration Configuration DTO
export class UpdateIntegrationConfigDto {
  @ApiPropertyOptional({ description: 'Integration configuration data' })
  @IsOptional()
  @IsObject()
  configData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Whether integration is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Email Server Configuration DTOs
export class CreateEmailServerConfigDto {
  @ApiProperty({ description: 'Email server configuration' })
  @ValidateNested()
  @Type(() => EmailServerConfigDto)
  emailConfig: EmailServerConfigDto;
}

export class UpdateEmailServerConfigDto {
  @ApiProperty({ description: 'Email server configuration' })
  @ValidateNested()
  @Type(() => EmailServerConfigDto)
  emailConfig: EmailServerConfigDto;
}

// Calendar Integration DTOs
export class CreateCalendarIntegrationDto {
  @ApiProperty({ description: 'Calendar integration configuration' })
  @ValidateNested()
  @Type(() => CalendarIntegrationConfigDto)
  calendarConfig: CalendarIntegrationConfigDto;
}

export class UpdateCalendarIntegrationDto {
  @ApiProperty({ description: 'Calendar integration configuration' })
  @ValidateNested()
  @Type(() => CalendarIntegrationConfigDto)
  calendarConfig: CalendarIntegrationConfigDto;
}

// API Key Management DTOs
export class AddApiKeyDto {
  @ApiProperty({ description: 'API key configuration' })
  @ValidateNested()
  @Type(() => ApiKeyConfigDto)
  apiKey: ApiKeyConfigDto;
}

export class UpdateApiKeyDto {
  @ApiProperty({ description: 'API key configuration' })
  @ValidateNested()
  @Type(() => ApiKeyConfigDto)
  apiKey: ApiKeyConfigDto;
}

// Webhook Management DTOs
export class AddWebhookDto {
  @ApiProperty({ description: 'Webhook configuration' })
  @ValidateNested()
  @Type(() => WebhookConfigDto)
  webhook: WebhookConfigDto;
}

export class UpdateWebhookDto {
  @ApiProperty({ description: 'Webhook configuration' })
  @ValidateNested()
  @Type(() => WebhookConfigDto)
  webhook: WebhookConfigDto;
}

// Backup Configuration DTOs
export class CreateBackupConfigDto {
  @ApiProperty({ description: 'Backup configuration' })
  @ValidateNested()
  @Type(() => BackupConfigDto)
  backupConfig: BackupConfigDto;
}

export class UpdateBackupConfigDto {
  @ApiProperty({ description: 'Backup configuration' })
  @ValidateNested()
  @Type(() => BackupConfigDto)
  backupConfig: BackupConfigDto;
}

// Test Connection DTO
export class TestConnectionDto {
  @ApiProperty({ description: 'Integration type to test' })
  @IsString()
  integrationType: string;

  @ApiPropertyOptional({ description: 'Test configuration data' })
  @IsOptional()
  @IsObject()
  testConfig?: Record<string, any>;
}

// Integration Status DTO
export class IntegrationStatusDto {
  @ApiProperty({ description: 'Integration configuration ID' })
  @IsString()
  configId: string;

  @ApiProperty({ description: 'Integration type' })
  @IsString()
  configType: string;

  @ApiProperty({ description: 'Whether integration is active' })
  @IsBoolean()
  isActive: boolean;

  @ApiProperty({ description: 'Last connection test result' })
  @IsOptional()
  @IsBoolean()
  lastTestResult?: boolean;

  @ApiProperty({ description: 'Last connection test timestamp' })
  @IsOptional()
  lastTestAt?: Date;

  @ApiProperty({ description: 'Integration configuration data (sanitized)' })
  @IsObject()
  configData: Record<string, any>;
}