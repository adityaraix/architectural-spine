import { IsDateString, IsNotEmpty, IsString } from 'class-validator';

export class CreateDailyUpdateDto {
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsDateString()
  date: string; // YYYY-MM-DD format
}
