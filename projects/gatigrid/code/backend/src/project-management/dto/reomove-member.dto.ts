import { IsString } from "class-validator";

export class RemoveMemberDto {
    @IsString()
    id : string
}