import { IsString, IsNumber, IsBoolean, IsDateString, IsOptional, IsNotEmpty, Min, Max, IsInt } from 'class-validator';

export class CreateLeavePolicyDto {
  @IsString()
  @IsNotEmpty()
  leaveTypeId: string;

  @IsNumber()
  @Min(0)
  @Max(31)
  monthlyQuota: number;

  @IsNumber()
  @Min(0)
  @Max(365)
  yearlyQuota: number;

  @IsBoolean()
  carryForward: boolean;

  @IsNumber()
  @Min(0)
  @Max(365)
  carryForwardMax: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  minDays?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  maxDays?: number;

  @IsOptional()
  @IsBoolean()
  allowProbation?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  advanceNoticeDays?: number;

  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean;

  @IsDateString()
  effectiveFrom: string;

  @IsOptional()
  @IsDateString()
  effectiveTo?: string;
}