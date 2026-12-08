import { CompanyRole, RecordStatus, EmploymentType } from '@prisma/client';
import { IsOptional, IsString, IsEnum, IsArray, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { SkillResponseDto } from './skill.dto';
import { CertificationResponseDto } from './certification.dto';
import { EmergencyContactResponseDto } from './emergency-contact.dto';

export class EmployeeBasicResponseDto {
  id: string;
  userId: string;
  companyId: string;
  employeeId?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: CompanyRole;
  status: RecordStatus;
  jobTitle?: string;
  departmentId?: string;
  departmentName?: string;
  managerId?: string;
  managerName?: string;
  workLocation?: string;
  employmentType?: EmploymentType;
  hireDate?: Date;
  joinDate?: Date;
  phoneNumber?: string;
}

export class EmployeeDetailedResponseDto extends EmployeeBasicResponseDto {
  salaryBand?: string;
  performanceRating?: number;
  lastPromotionDate?: Date;
  nextReviewDate?: Date;
  bio?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  personalWebsite?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  skills?: SkillResponseDto[];
  certifications?: CertificationResponseDto[];
  emergencyContacts?: EmergencyContactResponseDto[];
}

export class EmployeeDirectoryResponseDto {
  employees: EmployeeBasicResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class EmployeeSearchFiltersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsEnum(CompanyRole)
  role?: CompanyRole;

  @IsOptional()
  @IsEnum(EmploymentType)
  employmentType?: EmploymentType;

  @IsOptional()
  @IsString()
  workLocation?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  sortBy?: 'firstName' | 'lastName' | 'hireDate' | 'jobTitle';

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}