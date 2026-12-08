import { ArrayUnique, IsArray, IsUUID } from "class-validator";

export class AssignMembersDto{
    @IsArray()
    @ArrayUnique()
    @IsUUID('all', { each: true })
    members: string[];
}