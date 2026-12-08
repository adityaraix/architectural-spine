import { IsOptional, IsString, IsUrl, IsEmail, ValidateIf } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateMemberProfileDto {
  @ApiPropertyOptional({ description: 'Employee bio/description' })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ description: 'Phone number' })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({ description: 'LinkedIn profile URL' })
  @IsOptional()
  @ValidateIf((o) => o.linkedinUrl && o.linkedinUrl.trim() !== '')
  @IsUrl()
  linkedinUrl?: string;

  @ApiPropertyOptional({ description: 'GitHub profile URL' })
  @IsOptional()
  @ValidateIf((o) => o.githubUrl && o.githubUrl.trim() !== '')
  @IsUrl()
  githubUrl?: string;

  @ApiPropertyOptional({ description: 'Personal website URL' })
  @IsOptional()
  @ValidateIf((o) => o.personalWebsite && o.personalWebsite.trim() !== '')
  @IsUrl()
  personalWebsite?: string;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'City' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Country' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Timezone' })
  @IsOptional()
  @IsString()
  timezone?: string;
}