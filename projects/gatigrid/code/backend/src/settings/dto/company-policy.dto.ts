import { IsString, IsBoolean, IsOptional, IsObject, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCompanyPolicyDto {
  @ApiProperty({ description: 'Unique key for the policy' })
  @IsString()
  @IsNotEmpty()
  policyKey: string;

  @ApiProperty({ description: 'Human-readable name of the policy' })
  @IsString()
  @IsNotEmpty()
  policyName: string;

  @ApiProperty({ description: 'Description of what the policy does' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Whether the policy is enabled', default: false })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Additional configuration for the policy', required: false })
  @IsOptional()
  @IsObject()
  config?: Record<string, any>;
}

export class UpdateCompanyPolicyDto {
  @ApiProperty({ description: 'Whether the policy is enabled' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Additional configuration for the policy', required: false })
  @IsOptional()
  @IsObject()
  config?: Record<string, any>;
}

export class BulkUpdatePoliciesDto {
  @ApiProperty({ description: 'Array of policy updates' })
  policies: Array<{
    policyKey: string;
    enabled: boolean;
    config?: Record<string, any>;
  }>;
}