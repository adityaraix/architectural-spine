import { ProjectStatus } from "@prisma/client";
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from "class-validator";

export class UpdateProjectDto{
    @IsOptional()
    @IsString()
    title?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsDateString()
    deadline?: string;

    @IsString()
    projectManagerId? : string

    @IsOptional()
    @IsInt()
    @Min(1)
    teamSize?: number;

    @IsEnum(ProjectStatus)
    status : ProjectStatus
}