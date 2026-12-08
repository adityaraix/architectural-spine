import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateDailyUpdateDto {
  @IsString()
  @IsNotEmpty()
  message: string;
}
