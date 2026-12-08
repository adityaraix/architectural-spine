import { IsEnum, IsNotEmpty, IsOptional, IsString, Matches, IsEmail } from 'class-validator';
import { CompanyRole } from '@prisma/client';

export class CreateInviteDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsEnum(CompanyRole)
  role: CompanyRole;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  managerMemberId?: string;
}
