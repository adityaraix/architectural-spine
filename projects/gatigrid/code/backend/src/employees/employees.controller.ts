import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { EmployeesService } from './employees.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeBasicResponseDto,
  EmployeeDetailedResponseDto,
  EmployeeDirectoryResponseDto,
  EmployeeSearchFiltersDto,
  CreateSkillDto,
  UpdateSkillDto,
  SkillResponseDto,
  CreateCertificationDto,
  UpdateCertificationDto,
  CertificationResponseDto,
  CreateEmergencyContactDto,
  UpdateEmergencyContactDto,
  EmergencyContactResponseDto,
} from './dto';

@Controller('employees')
@UseGuards(JwtAuthGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  // Core Employee CRUD Operations

  @Post()
  async createEmployee(
    @Body() createEmployeeDto: CreateEmployeeDto,
    @Request() req: any,
  ): Promise<EmployeeDetailedResponseDto> {
    return this.employeesService.createEmployee(createEmployeeDto, req.user.userId);
  }

  @Get('directory')
  async getEmployeeDirectory(
    @Query() filters: EmployeeSearchFiltersDto,
    @Request() req: any,
  ): Promise<EmployeeDirectoryResponseDto> {
    return this.employeesService.getEmployeeDirectory(filters, req.user.userId);
  }

  @Get('search')
  async searchEmployees(
    @Query('q') query: string,
    @Request() req: any,
  ): Promise<EmployeeBasicResponseDto[]> {
    return this.employeesService.searchEmployees(query, req.user.userId);
  }

  @Get(':id')
  async getEmployeeById(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<EmployeeDetailedResponseDto> {
    return this.employeesService.getEmployeeById(id, req.user.userId);
  }

  @Put(':id')
  async updateEmployee(
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
    @Request() req: any,
  ): Promise<EmployeeDetailedResponseDto> {
    return this.employeesService.updateEmployee(id, updateEmployeeDto, req.user.userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteEmployee(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<void> {
    return this.employeesService.deleteEmployee(id, req.user.userId);
  }

  // Skills Management

  @Post(':id/skills')
  async addSkill(
    @Param('id') employeeId: string,
    @Body() createSkillDto: CreateSkillDto,
    @Request() req: any,
  ): Promise<SkillResponseDto> {
    return this.employeesService.addSkill(employeeId, createSkillDto, req.user.userId);
  }

  @Put(':id/skills/:skillId')
  async updateSkill(
    @Param('id') employeeId: string,
    @Param('skillId') skillId: string,
    @Body() updateSkillDto: UpdateSkillDto,
    @Request() req: any,
  ): Promise<SkillResponseDto> {
    return this.employeesService.updateSkill(employeeId, skillId, updateSkillDto, req.user.userId);
  }

  @Delete(':id/skills/:skillId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeSkill(
    @Param('id') employeeId: string,
    @Param('skillId') skillId: string,
    @Request() req: any,
  ): Promise<void> {
    return this.employeesService.removeSkill(employeeId, skillId, req.user.userId);
  }

  // Certifications Management

  @Post(':id/certifications')
  async addCertification(
    @Param('id') employeeId: string,
    @Body() createCertificationDto: CreateCertificationDto,
    @Request() req: any,
  ): Promise<CertificationResponseDto> {
    return this.employeesService.addCertification(employeeId, createCertificationDto, req.user.userId);
  }

  @Put(':id/certifications/:certificationId')
  async updateCertification(
    @Param('id') employeeId: string,
    @Param('certificationId') certificationId: string,
    @Body() updateCertificationDto: UpdateCertificationDto,
    @Request() req: any,
  ): Promise<CertificationResponseDto> {
    return this.employeesService.updateCertification(
      employeeId,
      certificationId,
      updateCertificationDto,
      req.user.userId,
    );
  }

  @Delete(':id/certifications/:certificationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeCertification(
    @Param('id') employeeId: string,
    @Param('certificationId') certificationId: string,
    @Request() req: any,
  ): Promise<void> {
    return this.employeesService.removeCertification(employeeId, certificationId, req.user.userId);
  }

  // Emergency Contacts Management

  @Post(':id/emergency-contacts')
  async addEmergencyContact(
    @Param('id') employeeId: string,
    @Body() createEmergencyContactDto: CreateEmergencyContactDto,
    @Request() req: any,
  ): Promise<EmergencyContactResponseDto> {
    return this.employeesService.addEmergencyContact(employeeId, createEmergencyContactDto, req.user.userId);
  }

  @Put(':id/emergency-contacts/:contactId')
  async updateEmergencyContact(
    @Param('id') employeeId: string,
    @Param('contactId') contactId: string,
    @Body() updateEmergencyContactDto: UpdateEmergencyContactDto,
    @Request() req: any,
  ): Promise<EmergencyContactResponseDto> {
    return this.employeesService.updateEmergencyContact(
      employeeId,
      contactId,
      updateEmergencyContactDto,
      req.user.userId,
    );
  }

  @Delete(':id/emergency-contacts/:contactId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeEmergencyContact(
    @Param('id') employeeId: string,
    @Param('contactId') contactId: string,
    @Request() req: any,
  ): Promise<void> {
    return this.employeesService.removeEmergencyContact(employeeId, contactId, req.user.userId);
  }
}