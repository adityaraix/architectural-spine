import { IsString, IsOptional, IsEnum, IsUUID, IsDateString, MinLength, MaxLength, IsUrl, IsPhoneNumber, IsDecimal, ValidateIf } from 'class-validator';
import { EmploymentType } from '@prisma/client';

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  jobTitle?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsUUID()
  managerId?: string;

  @IsOptional()
  @IsDateString()
  hireDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  workLocation?: string;

  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  salaryBand?: string;

  @IsOptional()
  @IsDecimal({ decimal_digits: '2' })
  performanceRating?: number;

  @IsOptional()
  @IsDateString()
  lastPromotionDate?: string;

  @IsOptional()
  @IsDateString()
  nextReviewDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @ValidateIf((o) => o.linkedinUrl && o.linkedinUrl.trim() !== '')
  @IsUrl()
  linkedinUrl?: string;

  @IsOptional()
  @ValidateIf((o) => o.githubUrl && o.githubUrl.trim() !== '')
  @IsUrl()
  githubUrl?: string;

  @IsOptional()
  @ValidateIf((o) => o.personalWebsite && o.personalWebsite.trim() !== '')
  @IsUrl()
  personalWebsite?: string;

  @IsOptional()
  @ValidateIf((o) => o.phoneNumber && o.phoneNumber.trim() !== '')
  @IsPhoneNumber()
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  timezone?: string;
}