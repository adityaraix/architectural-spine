import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { DepartmentsService } from './departments.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('departments')
@UseGuards(JwtAuthGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  getDepartments(@CurrentUser('sub') userId: string) {
    return this.departmentsService.getDepartments(userId);
  }

  @Get('potential-heads')
  getPotentialHeads(@CurrentUser('sub') userId: string) {
    return this.departmentsService.getPotentialHeads(userId);
  }

  @Post()
  createDepartment(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateDepartmentDto,
  ) {
    return this.departmentsService.createDepartment(userId, dto);
  }

  @Put(':id')
  updateDepartment(
    @CurrentUser('sub') userId: string,
    @Param('id') departmentId: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.departmentsService.updateDepartment(userId, departmentId, dto);
  }

  @Delete(':id')
  deleteDepartment(
    @CurrentUser('sub') userId: string,
    @Param('id') departmentId: string,
  ) {
    return this.departmentsService.deleteDepartment(userId, departmentId);
  }
}