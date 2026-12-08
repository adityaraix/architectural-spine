import { IsString, MinLength, IsEnum, IsOptional, IsArray } from "class-validator"
import { TicketCategory, TicketPriority } from "@prisma/client"

export class CreateTicketDto {
    @IsString()
    @MinLength(3)
    title: string

    @IsString()
    @MinLength(5)
    description: string

    @IsEnum(TicketCategory)
    category: TicketCategory

    @IsEnum(TicketPriority)
    priority: TicketPriority

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[]

    @IsOptional()
    @IsString()
    dueDate?: string
}