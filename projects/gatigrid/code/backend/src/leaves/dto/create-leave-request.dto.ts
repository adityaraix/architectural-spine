import { IsString, IsDateString, IsOptional, IsNotEmpty, IsEnum, IsUrl } from 'class-validator';
import { HalfDayType } from '@prisma/client';

export class CreateLeaveRequestDto {
  @IsString()
  @IsNotEmpty()
  leaveTypeId: string;

  @IsDateString()
  fromDate: string;

  @IsDateString()
  toDate: string;

  @IsOptional()
  @IsEnum(HalfDayType)
  halfDayType?: HalfDayType;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsUrl()
  attachmentUrl?: string;
}