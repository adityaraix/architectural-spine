import { IsDateString, IsInt, IsString, IsUUID, Min } from "class-validator";

export class CreateProjectDto{
    @IsString()
    title: string;

    @IsString()
    description?: string;

    @IsUUID()
    projectManagerId: string;

    @IsDateString()
    deadline: string;

    @IsInt()
    @Min(1)
    teamSize: number;
}