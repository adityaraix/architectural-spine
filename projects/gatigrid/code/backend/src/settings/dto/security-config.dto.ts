import { IsString, IsNumber, IsBoolean, IsOptional, IsArray, IsObject, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

class PasswordPolicyDto {
  @ApiProperty({ description: 'Minimum password length', minimum: 6, maximum: 128 })
  @IsNumber()
  @Min(6)
  @Max(128)
  minLength: number;

  @ApiProperty({ description: 'Maximum password length', minimum: 8, maximum: 256 })
  @IsNumber()
  @Min(8)
  @Max(256)
  maxLength: number;

  @ApiProperty({ description: 'Require uppercase letters' })
  @IsBoolean()
  requireUppercase: boolean;

  @ApiProperty({ description: 'Require lowercase letters' })
  @IsBoolean()
  requireLowercase: boolean;

  @ApiProperty({ description: 'Require numbers' })
  @IsBoolean()
  requireNumbers: boolean;

  @ApiProperty({ description: 'Require special characters' })
  @IsBoolean()
  requireSpecialChars: boolean;

  @ApiPropertyOptional({ description: 'Prevent password reuse (number of previous passwords)', minimum: 0, maximum: 24 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  preventReuse?: number;

  @ApiPropertyOptional({ description: 'Password expiration in days', minimum: 0, maximum: 365 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  expirationDays?: number;
}

class SessionConfigDto {
  @ApiProperty({ description: 'Session timeout in minutes', minimum: 5, maximum: 1440 })
  @IsNumber()
  @Min(5)
  @Max(1440)
  timeoutMinutes: number;

  @ApiProperty({ description: 'Maximum concurrent sessions per user', minimum: 1, maximum: 10 })
  @IsNumber()
  @Min(1)
  @Max(10)
  maxConcurrentSessions: number;

  @ApiProperty({ description: 'Require re-authentication for sensitive operations' })
  @IsBoolean()
  requireReauth: boolean;

  @ApiPropertyOptional({ description: 'Session timeout warning in minutes before expiration', minimum: 1, maximum: 60 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(60)
  warningMinutes?: number;

  @ApiProperty({ description: 'Automatically logout inactive users' })
  @IsBoolean()
  autoLogoutInactive: boolean;
}

class TwoFactorConfigDto {
  @ApiProperty({ description: 'Enable two-factor authentication' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Require 2FA for all users' })
  @IsBoolean()
  required: boolean;

  @ApiPropertyOptional({ description: 'Allowed 2FA methods', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedMethods?: string[];

  @ApiPropertyOptional({ description: 'Grace period for 2FA setup in days', minimum: 0, maximum: 30 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(30)
  gracePeriodDays?: number;
}

class AccessControlDto {
  @ApiProperty({ description: 'Resource or endpoint pattern' })
  @IsString()
  resource: string;

  @ApiProperty({ description: 'Required roles', type: [String] })
  @IsArray()
  @IsString({ each: true })
  roles: string[];

  @ApiProperty({ description: 'HTTP methods allowed', type: [String] })
  @IsArray()
  @IsString({ each: true })
  methods: string[];

  @ApiPropertyOptional({ description: 'Additional conditions' })
  @IsOptional()
  @IsObject()
  conditions?: Record<string, any>;
}

class IPRestrictionDto {
  @ApiProperty({ description: 'IP address or CIDR range' })
  @IsString()
  ipRange: string;

  @ApiProperty({ description: 'Restriction type: allow or deny' })
  @IsString()
  type: 'allow' | 'deny';

  @ApiPropertyOptional({ description: 'Description of the restriction' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Whether the restriction is active' })
  @IsBoolean()
  enabled: boolean;
}

export class CreateSecurityConfigDto {
  @ApiProperty({ description: 'Password policy configuration' })
  @ValidateNested()
  @Type(() => PasswordPolicyDto)
  passwordPolicy: PasswordPolicyDto;

  @ApiProperty({ description: 'Session configuration' })
  @ValidateNested()
  @Type(() => SessionConfigDto)
  sessionConfig: SessionConfigDto;

  @ApiProperty({ description: 'Two-factor authentication configuration' })
  @ValidateNested()
  @Type(() => TwoFactorConfigDto)
  twoFactorConfig: TwoFactorConfigDto;

  @ApiPropertyOptional({ description: 'Access control rules', type: [AccessControlDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AccessControlDto)
  accessControls?: AccessControlDto[];

  @ApiPropertyOptional({ description: 'IP address restrictions', type: [IPRestrictionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IPRestrictionDto)
  ipRestrictions?: IPRestrictionDto[];
}

export class UpdateSecurityConfigDto extends PartialType(CreateSecurityConfigDto) {}

export class UpdatePasswordPolicyDto {
  @ApiPropertyOptional({ description: 'Password policy updates' })
  @IsOptional()
  @ValidateNested()
  @Type(() => PasswordPolicyDto)
  passwordPolicy?: Partial<PasswordPolicyDto>;
}

export class UpdateSessionConfigDto {
  @ApiPropertyOptional({ description: 'Session configuration updates' })
  @IsOptional()
  @ValidateNested()
  @Type(() => SessionConfigDto)
  sessionConfig?: Partial<SessionConfigDto>;
}

export class UpdateTwoFactorConfigDto {
  @ApiPropertyOptional({ description: 'Two-factor authentication updates' })
  @IsOptional()
  @ValidateNested()
  @Type(() => TwoFactorConfigDto)
  twoFactorConfig?: Partial<TwoFactorConfigDto>;
}

export class AddAccessControlRuleDto {
  @ApiProperty({ description: 'Access control rule to add' })
  @ValidateNested()
  @Type(() => AccessControlDto)
  rule: AccessControlDto;
}

export class AddIPRestrictionDto {
  @ApiProperty({ description: 'IP restriction to add' })
  @ValidateNested()
  @Type(() => IPRestrictionDto)
  restriction: IPRestrictionDto;
}