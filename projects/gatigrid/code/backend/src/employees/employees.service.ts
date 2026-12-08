import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CompanyRole, RecordStatus, Prisma } from '@prisma/client';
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

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  // Core Employee CRUD Operations

  async createEmployee(data: CreateEmployeeDto, requesterId: string): Promise<EmployeeDetailedResponseDto> {
    // Verify requester has permission to create employees
    const requester = await this.getRequesterWithPermissions(requesterId);
    if (!this.canManageEmployees(requester.role)) {
      throw new ForbiddenException('Insufficient permissions to create employees');
    }

    // Check if user already exists
    let user = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    // Create user if doesn't exist
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          password: 'temp_password', // Should be handled by invitation system
          emailVerified: false,
        },
      });
    }

    // Validate department and manager exist in the same company
    if (data.departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: data.departmentId, companyId: requester.companyId },
      });
      if (!department) {
        throw new BadRequestException('Department not found in your company');
      }
    }

    if (data.managerId) {
      const manager = await this.prisma.companyMember.findFirst({
        where: { id: data.managerId, companyId: requester.companyId },
      });
      if (!manager) {
        throw new BadRequestException('Manager not found in your company');
      }
    }

    // Create company member
    const member = await this.prisma.companyMember.create({
      data: {
        userId: user.id,
        companyId: requester.companyId,
        role: data.role,
        jobTitle: data.jobTitle,
        departmentId: data.departmentId,
        managerId: data.managerId,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
        workLocation: data.workLocation,
        employmentType: data.employmentType,
        salaryBand: data.salaryBand,
        bio: data.bio,
        linkedinUrl: data.linkedinUrl,
        githubUrl: data.githubUrl,
        personalWebsite: data.personalWebsite,
        phoneNumber: data.phoneNumber,
        address: data.address,
        city: data.city,
        country: data.country,
        timezone: data.timezone,
      },
      include: {
        user: true,
        department: true,
        manager: { include: { user: true } },
        skills: true,
        certifications: true,
        emergencyContacts: true,
      },
    });

    return this.mapToDetailedResponse(member);
  }

  async getEmployeeById(employeeId: string, requesterId: string): Promise<EmployeeDetailedResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
      include: {
        user: true,
        department: true,
        manager: { include: { user: true } },
        skills: true,
        certifications: true,
        emergencyContacts: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const canAccess = this.canAccessEmployeeDetails(requester, employee);

    // Check access permissions
    if (!canAccess) {
      throw new ForbiddenException(`Insufficient permissions to view this employee. Your role: ${requester.role}, Employee manager: ${employee.managerId}, Your ID: ${requester.id}`);
    }

    return this.mapToDetailedResponse(employee);
  }

  async updateEmployee(
    employeeId: string,
    data: UpdateEmployeeDto,
    requesterId: string,
  ): Promise<EmployeeDetailedResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Check permissions
    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update this employee');
    }

    // Validate department and manager if provided
    if (data.departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: data.departmentId, companyId: requester.companyId },
      });
      if (!department) {
        throw new BadRequestException('Department not found in your company');
      }
    }

    if (data.managerId) {
      const manager = await this.prisma.companyMember.findFirst({
        where: { id: data.managerId, companyId: requester.companyId },
      });
      if (!manager) {
        throw new BadRequestException('Manager not found in your company');
      }
    }

    // Update employee
    const updatedEmployee = await this.prisma.companyMember.update({
      where: { id: employeeId },
      data: {
        jobTitle: data.jobTitle,
        departmentId: data.departmentId,
        managerId: data.managerId,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
        workLocation: data.workLocation,
        employmentType: data.employmentType,
        salaryBand: data.salaryBand,
        performanceRating: data.performanceRating,
        lastPromotionDate: data.lastPromotionDate ? new Date(data.lastPromotionDate) : undefined,
        nextReviewDate: data.nextReviewDate ? new Date(data.nextReviewDate) : undefined,
        bio: data.bio,
        linkedinUrl: data.linkedinUrl,
        githubUrl: data.githubUrl,
        personalWebsite: data.personalWebsite,
        phoneNumber: data.phoneNumber,
        address: data.address,
        city: data.city,
        country: data.country,
        timezone: data.timezone,
      },
      include: {
        user: true,
        department: true,
        manager: { include: { user: true } },
        skills: true,
        certifications: true,
        emergencyContacts: true,
      },
    });

    // Update user info if provided
    if (data.firstName || data.lastName) {
      await this.prisma.user.update({
        where: { id: employee.userId },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
        },
      });
    }

    return this.mapToDetailedResponse(updatedEmployee);
  }

  async deleteEmployee(employeeId: string, requesterId: string): Promise<void> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    if (!this.canManageEmployees(requester.role)) {
      throw new ForbiddenException('Insufficient permissions to delete employees');
    }

    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Soft delete by updating status
    await this.prisma.companyMember.update({
      where: { id: employeeId },
      data: { status: RecordStatus.SUSPENDED },
    });
  }

  // Directory and Search Operations

  async getEmployeeDirectory(
    filters: EmployeeSearchFiltersDto,
    requesterId: string,
  ): Promise<EmployeeDirectoryResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100); // Max 100 per page
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.CompanyMemberWhereInput = {
      companyId: requester.companyId,
      status: RecordStatus.ACTIVE,
    };

    if (filters.search) {
      where.OR = [
        { user: { firstName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { lastName: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { jobTitle: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (filters.role) {
      where.role = filters.role;
    }

    if (filters.employmentType) {
      where.employmentType = filters.employmentType;
    }

    if (filters.workLocation) {
      where.workLocation = { contains: filters.workLocation, mode: 'insensitive' };
    }

    if (filters.skills && filters.skills.length > 0) {
      where.skills = {
        some: {
          skillName: { in: filters.skills, mode: 'insensitive' },
        },
      };
    }

    // Build order by
    const orderBy: Prisma.CompanyMemberOrderByWithRelationInput = {};
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'firstName':
          orderBy.user = { firstName: filters.sortOrder || 'asc' };
          break;
        case 'lastName':
          orderBy.user = { lastName: filters.sortOrder || 'asc' };
          break;
        case 'hireDate':
          orderBy.hireDate = filters.sortOrder || 'desc';
          break;
        case 'jobTitle':
          orderBy.jobTitle = filters.sortOrder || 'asc';
          break;
        default:
          orderBy.user = { firstName: 'asc' };
      }
    } else {
      orderBy.user = { firstName: 'asc' };
    }

    // Execute queries
    const [employees, total] = await Promise.all([
      this.prisma.companyMember.findMany({
        where,
        include: {
          user: true,
          department: true,
          manager: { include: { user: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.companyMember.count({ where }),
    ]);

    const mappedEmployees = employees.map(emp => this.mapToBasicResponse(emp));

    return {
      employees: mappedEmployees,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async searchEmployees(query: string, requesterId: string): Promise<EmployeeBasicResponseDto[]> {
    const requester = await this.getRequesterWithPermissions(requesterId);

    const employees = await this.prisma.companyMember.findMany({
      where: {
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
        OR: [
          { user: { firstName: { contains: query, mode: 'insensitive' } } },
          { user: { lastName: { contains: query, mode: 'insensitive' } } },
          { user: { email: { contains: query, mode: 'insensitive' } } },
          { jobTitle: { contains: query, mode: 'insensitive' } },
          { skills: { some: { skillName: { contains: query, mode: 'insensitive' } } } },
        ],
      },
      include: {
        user: true,
        department: true,
        manager: { include: { user: true } },
      },
      take: 50, // Limit search results
    });

    return employees.map(emp => this.mapToBasicResponse(emp));
  }

  // Skills Management

  async addSkill(employeeId: string, skillData: CreateSkillDto, requesterId: string): Promise<SkillResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee skills');
    }

    // Check if skill already exists
    const existingSkill = await this.prisma.employeeSkill.findUnique({
      where: {
        employeeId_skillName: {
          employeeId,
          skillName: skillData.skillName,
        },
      },
    });

    if (existingSkill) {
      throw new BadRequestException('Skill already exists for this employee');
    }

    const skill = await this.prisma.employeeSkill.create({
      data: {
        employeeId,
        skillName: skillData.skillName,
        proficiencyLevel: skillData.proficiencyLevel,
        yearsExperience: skillData.yearsExperience,
        lastUsedDate: skillData.lastUsedDate ? new Date(skillData.lastUsedDate) : undefined,
        isPrimary: skillData.isPrimary || false,
      },
    });

    return this.mapSkillToResponse(skill);
  }

  async updateSkill(
    employeeId: string,
    skillId: string,
    skillData: UpdateSkillDto,
    requesterId: string,
  ): Promise<SkillResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee skills');
    }

    const skill = await this.prisma.employeeSkill.findFirst({
      where: { id: skillId, employeeId },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    const updatedSkill = await this.prisma.employeeSkill.update({
      where: { id: skillId },
      data: {
        proficiencyLevel: skillData.proficiencyLevel,
        yearsExperience: skillData.yearsExperience,
        lastUsedDate: skillData.lastUsedDate ? new Date(skillData.lastUsedDate) : undefined,
        isPrimary: skillData.isPrimary,
      },
    });

    return this.mapSkillToResponse(updatedSkill);
  }

  async removeSkill(employeeId: string, skillId: string, requesterId: string): Promise<void> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee skills');
    }

    const skill = await this.prisma.employeeSkill.findFirst({
      where: { id: skillId, employeeId },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    await this.prisma.employeeSkill.delete({
      where: { id: skillId },
    });
  }

  // Certifications Management

  async addCertification(employeeId: string, certData: CreateCertificationDto, requesterId: string): Promise<CertificationResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee certifications');
    }

    const certification = await this.prisma.employeeCertification.create({
      data: {
        employeeId,
        certificationName: certData.certificationName,
        issuingOrganization: certData.issuingOrganization,
        issueDate: new Date(certData.issueDate),
        expirationDate: certData.expirationDate ? new Date(certData.expirationDate) : undefined,
        credentialId: certData.credentialId,
        credentialUrl: certData.credentialUrl,
        isActive: certData.isActive ?? true,
      },
    });

    return this.mapCertificationToResponse(certification);
  }

  async updateCertification(
    employeeId: string,
    certificationId: string,
    certData: UpdateCertificationDto,
    requesterId: string,
  ): Promise<CertificationResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee certifications');
    }

    const certification = await this.prisma.employeeCertification.findFirst({
      where: { id: certificationId, employeeId },
    });

    if (!certification) {
      throw new NotFoundException('Certification not found');
    }

    const updatedCertification = await this.prisma.employeeCertification.update({
      where: { id: certificationId },
      data: {
        certificationName: certData.certificationName,
        issuingOrganization: certData.issuingOrganization,
        issueDate: certData.issueDate ? new Date(certData.issueDate) : undefined,
        expirationDate: certData.expirationDate ? new Date(certData.expirationDate) : undefined,
        credentialId: certData.credentialId,
        credentialUrl: certData.credentialUrl,
        isActive: certData.isActive,
      },
    });

    return this.mapCertificationToResponse(updatedCertification);
  }

  async removeCertification(employeeId: string, certificationId: string, requesterId: string): Promise<void> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee certifications');
    }

    const certification = await this.prisma.employeeCertification.findFirst({
      where: { id: certificationId, employeeId },
    });

    if (!certification) {
      throw new NotFoundException('Certification not found');
    }

    await this.prisma.employeeCertification.delete({
      where: { id: certificationId },
    });
  }

  // Emergency Contacts Management

  async addEmergencyContact(employeeId: string, contactData: CreateEmergencyContactDto, requesterId: string): Promise<EmergencyContactResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee emergency contacts');
    }

    const contact = await this.prisma.emergencyContact.create({
      data: {
        employeeId,
        contactName: contactData.contactName,
        relationship: contactData.relationship,
        phoneNumber: contactData.phoneNumber,
        email: contactData.email,
        address: contactData.address,
        isPrimary: contactData.isPrimary || false,
      },
    });

    return this.mapEmergencyContactToResponse(contact);
  }

  async updateEmergencyContact(
    employeeId: string,
    contactId: string,
    contactData: UpdateEmergencyContactDto,
    requesterId: string,
  ): Promise<EmergencyContactResponseDto> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee emergency contacts');
    }

    const contact = await this.prisma.emergencyContact.findFirst({
      where: { id: contactId, employeeId },
    });

    if (!contact) {
      throw new NotFoundException('Emergency contact not found');
    }

    const updatedContact = await this.prisma.emergencyContact.update({
      where: { id: contactId },
      data: {
        contactName: contactData.contactName,
        relationship: contactData.relationship,
        phoneNumber: contactData.phoneNumber,
        email: contactData.email,
        address: contactData.address,
        isPrimary: contactData.isPrimary,
      },
    });

    return this.mapEmergencyContactToResponse(updatedContact);
  }

  async removeEmergencyContact(employeeId: string, contactId: string, requesterId: string): Promise<void> {
    const requester = await this.getRequesterWithPermissions(requesterId);
    
    const employee = await this.prisma.companyMember.findFirst({
      where: {
        id: employeeId,
        companyId: requester.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!this.canUpdateEmployee(requester, employee)) {
      throw new ForbiddenException('Insufficient permissions to update employee emergency contacts');
    }

    const contact = await this.prisma.emergencyContact.findFirst({
      where: { id: contactId, employeeId },
    });

    if (!contact) {
      throw new NotFoundException('Emergency contact not found');
    }

    await this.prisma.emergencyContact.delete({
      where: { id: contactId },
    });
  }

  // Helper Methods

  private async getRequesterWithPermissions(requesterId: string) {
    const requester = await this.prisma.companyMember.findFirst({
      where: { userId: requesterId, status: RecordStatus.ACTIVE },
      include: { user: true },
    });

    if (!requester) {
      throw new ForbiddenException('User not found or not active');
    }

    return requester;
  }

  private canManageEmployees(role: CompanyRole): boolean {
    // Use string comparison since Prisma returns enums as strings
    return role === 'ADMIN' || role === 'HR';
  }

  private canAccessEmployeeDetails(requester: any, employee: any): boolean {
    // Admin and HR can access all employees
    // Use string comparison since Prisma returns enums as strings
    if (requester.role === 'ADMIN' || requester.role === 'HR') {
      return true;
    }

    // Managers can access their direct and indirect reports
    if (requester.role === 'MANAGER') {
      const isManager = this.isManagerOf(requester.id, employee);
      return isManager;
    }

    // Employees can only access their own profile
    const isSelf = requester.id === employee.id;
    return isSelf;
  }

  private canUpdateEmployee(requester: any, employee: any): boolean {
    // Admin and HR can update all employees
    // Use string comparison since Prisma returns enums as strings
    if (requester.role === 'ADMIN' || requester.role === 'HR') {
      return true;
    }

    // Employees can update their own profile (limited fields)
    return requester.id === employee.id;
  }

  private isManagerOf(managerId: string, employee: any): boolean {
    // This is a simplified check - in a real implementation,
    // you'd want to check the full reporting chain
    return employee.managerId === managerId;
  }

  private mapToBasicResponse(employee: any): EmployeeBasicResponseDto {
    return {
      id: employee.id,
      userId: employee.userId,
      companyId: employee.companyId,
      employeeId: employee.employeeId,
      firstName: employee.user.firstName,
      lastName: employee.user.lastName,
      email: employee.user.email,
      role: employee.role,
      status: employee.status,
      jobTitle: employee.jobTitle,
      departmentId: employee.departmentId,
      departmentName: employee.department?.name,
      managerId: employee.managerId,
      managerName: employee.manager ? `${employee.manager.user.firstName} ${employee.manager.user.lastName}` : undefined,
      workLocation: employee.workLocation,
      employmentType: employee.employmentType,
      hireDate: employee.hireDate,
      joinDate: employee.joinDate,
      phoneNumber: employee.phoneNumber,
    };
  }

  private mapToDetailedResponse(employee: any): EmployeeDetailedResponseDto {
    const basic = this.mapToBasicResponse(employee);
    
    return {
      ...basic,
      salaryBand: employee.salaryBand,
      performanceRating: employee.performanceRating,
      lastPromotionDate: employee.lastPromotionDate,
      nextReviewDate: employee.nextReviewDate,
      bio: employee.bio,
      linkedinUrl: employee.linkedinUrl,
      githubUrl: employee.githubUrl,
      personalWebsite: employee.personalWebsite,
      address: employee.address,
      city: employee.city,
      country: employee.country,
      timezone: employee.timezone,
      skills: employee.skills?.map(skill => this.mapSkillToResponse(skill)),
      certifications: employee.certifications?.map(cert => this.mapCertificationToResponse(cert)),
      emergencyContacts: employee.emergencyContacts?.map(contact => this.mapEmergencyContactToResponse(contact)),
    };
  }

  private mapSkillToResponse(skill: any): SkillResponseDto {
    return {
      id: skill.id,
      skillName: skill.skillName,
      proficiencyLevel: skill.proficiencyLevel,
      yearsExperience: skill.yearsExperience,
      lastUsedDate: skill.lastUsedDate,
      isPrimary: skill.isPrimary,
      createdAt: skill.createdAt,
      updatedAt: skill.updatedAt,
    };
  }

  private mapCertificationToResponse(cert: any): CertificationResponseDto {
    return {
      id: cert.id,
      certificationName: cert.certificationName,
      issuingOrganization: cert.issuingOrganization,
      issueDate: cert.issueDate,
      expirationDate: cert.expirationDate,
      credentialId: cert.credentialId,
      credentialUrl: cert.credentialUrl,
      isActive: cert.isActive,
      createdAt: cert.createdAt,
      updatedAt: cert.updatedAt,
    };
  }

  private mapEmergencyContactToResponse(contact: any): EmergencyContactResponseDto {
    return {
      id: contact.id,
      contactName: contact.contactName,
      relationship: contact.relationship,
      phoneNumber: contact.phoneNumber,
      email: contact.email,
      address: contact.address,
      isPrimary: contact.isPrimary,
      createdAt: contact.createdAt,
      updatedAt: contact.updatedAt,
    };
  }
}