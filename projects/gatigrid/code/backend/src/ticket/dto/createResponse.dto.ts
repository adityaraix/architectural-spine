import { IsBoolean, IsOptional, IsString, IsEnum } from 'class-validator';
import { TicketStatus } from '@prisma/client';

export class CreateResponseDto {

  @IsString()
  content: string;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;

  @IsOptional()
  @IsBoolean()
  isSolution?: boolean;

  // ✅ ADD THIS
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;
}
