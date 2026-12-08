import { Type } from "class-transformer"
import { IsDate, IsString, IsDateString } from "class-validator"

export class CompanyHolidaysDto{
    @IsString()
    name : string
    
    @IsDateString()
    date : string
}