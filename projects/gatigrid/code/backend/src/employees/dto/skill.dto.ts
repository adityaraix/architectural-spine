import { IsString, IsEnum, IsOptional, IsInt, IsBoolean, IsDateString, Min, Max, MaxLength } from 'class-validator';
import { ProficiencyLevel } from '@prisma/client';

export class CreateSkillDto {
  @IsString()
  @MaxLength(100)
  skillName: string;

  @IsEnum(ProficiencyLevel)
  proficiencyLevel: ProficiencyLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  yearsExperience?: number;

  @IsOptional()
  @IsDateString()
  lastUsedDate?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class UpdateSkillDto {
  @IsOptional()
  @IsEnum(ProficiencyLevel)
  proficiencyLevel?: ProficiencyLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  yearsExperience?: number;

  @IsOptional()
  @IsDateString()
  lastUsedDate?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class SkillResponseDto {
  id: string;
  skillName: string;
  proficiencyLevel: ProficiencyLevel;
  yearsExperience?: number;
  lastUsedDate?: Date;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}