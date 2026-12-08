import { TicketStatus, TicketPriority, TicketCategory } from "@prisma/client";
import { IsEnum, IsOptional, IsString, IsArray, MinLength, IsDateString } from "class-validator";

export class UpdateTicketStatusDto {
    @IsEnum(TicketStatus)
    status: TicketStatus

    @IsOptional()
    @IsString()
    response?: string;
}

export class UpdateTicketDto {
    @IsOptional()
    @IsString()
    @MinLength(1)
    title?: string;

    @IsOptional()
    @IsString()
    @MinLength(1)
    description?: string;

    @IsOptional()
    @IsEnum(TicketStatus)
    status?: TicketStatus;

    @IsOptional()
    @IsEnum(TicketPriority)
    priority?: TicketPriority;

    @IsOptional()
    @IsEnum(TicketCategory)
    category?: TicketCategory;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @IsOptional()
    @IsDateString()
    dueDate?: string;

    @IsOptional()
    @IsString()
    assignedToId?: string;
}