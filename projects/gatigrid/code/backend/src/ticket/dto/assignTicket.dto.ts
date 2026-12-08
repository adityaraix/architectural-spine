import { IsString, IsOptional } from "class-validator";

export class AssignTicketDto {
    @IsString()
    assignedToId: string;

    @IsOptional()
    @IsString()
    note?: string;
}