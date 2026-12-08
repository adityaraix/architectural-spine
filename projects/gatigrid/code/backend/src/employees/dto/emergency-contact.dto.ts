import { IsString, IsOptional, IsEmail, IsBoolean, IsPhoneNumber, MaxLength } from 'class-validator';

export class CreateEmergencyContactDto {
  @IsString()
  @MaxLength(100)
  contactName: string;

  @IsString()
  @MaxLength(50)
  relationship: string;

  @IsPhoneNumber()
  phoneNumber: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class UpdateEmergencyContactDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  relationship?: string;

  @IsOptional()
  @IsPhoneNumber()
  phoneNumber?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class EmergencyContactResponseDto {
  id: string;
  contactName: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}