import { IsString, IsOptional, IsDateString, IsUrl, IsBoolean, MaxLength } from 'class-validator';

export class CreateCertificationDto {
  @IsString()
  @MaxLength(200)
  certificationName: string;

  @IsString()
  @MaxLength(200)
  issuingOrganization: string;

  @IsDateString()
  issueDate: string;

  @IsOptional()
  @IsDateString()
  expirationDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  credentialId?: string;

  @IsOptional()
  @IsUrl()
  credentialUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCertificationDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  certificationName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  issuingOrganization?: string;

  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @IsOptional()
  @IsDateString()
  expirationDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  credentialId?: string;

  @IsOptional()
  @IsUrl()
  credentialUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CertificationResponseDto {
  id: string;
  certificationName: string;
  issuingOrganization: string;
  issueDate: Date;
  expirationDate?: Date;
  credentialId?: string;
  credentialUrl?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}