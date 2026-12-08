import { IsString, IsBoolean, IsNotEmpty, Length, IsOptional, Matches } from 'class-validator';

export class CreateLeaveTypeDto {
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  name: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 10)
  code: string;

  @IsBoolean()
  paid: boolean;

  @IsOptional()
  @IsString()
  @Length(1, 500)
  description?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Color code must be a valid hex color (e.g., #FF5733)' })
  colorCode?: string;
}