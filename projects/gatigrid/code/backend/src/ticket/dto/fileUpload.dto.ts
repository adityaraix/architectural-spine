import { IsString, IsOptional, IsNumber, Min, Max } from "class-validator";

export class FileUploadDto {
    @IsString()
    fileName: string;

    @IsString()
    originalName: string;

    @IsString()
    mimeType: string;

    @IsNumber()
    @Min(1)
    @Max(10 * 1024 * 1024) // 10MB max
    fileSize: number;

    @IsString()
    filePath: string;

    @IsOptional()
    @IsString()
    ticketId?: string;

    @IsOptional()
    @IsString()
    responseId?: string;
}