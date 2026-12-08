import {  IsDateString, IsOptional, IsString } from "class-validator";

export class ResponseDto{
    @IsString()
    message: string;

    @IsOptional()
    @IsDateString()
    date?: string; // YYYY-MM-DD
}