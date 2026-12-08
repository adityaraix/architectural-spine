import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { RecordStatus, CompanyRole } from '@prisma/client';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Get all departments for a company
  async getDepartments(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
      include: { company: true },
    });

    if (!member) {
      throw new UnauthorizedException('Company membership not found');
    }

    const departments = await this.prisma.department.findMany({
      where: { 
        companyId: member.companyId,
        status: RecordStatus.ACTIVE,
      },
      include: {
        _count: {
          select: { members: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Get department heads separately
    const headIds = departments.map(d => d.headId).filter((id): id is string => id !== null);
    const departmentHeads = headIds.length > 0 ? await this.prisma.companyMember.findMany({
      where: {
        id: { in: headIds },
      },
      include: {
        user: {
          select: { email: true },
        },
      },
    }) : [];

    const headsMap = new Map(departmentHeads.map(head => [head.id, head]));

    return departments.map(dept => ({
      id: dept.id,
      name: dept.name,
      description: dept.description,
      headId: dept.headId,
      memberCount: dept._count.members,
      head: dept.headId && headsMap.has(dept.headId) ? {
        id: headsMap.get(dept.headId)!.id,
        email: headsMap.get(dept.headId)!.user.email,
      } : null,
      createdAt: dept.createdAt,
      updatedAt: dept.updatedAt,
    }));
  }

  // Create a new department
  async createDepartment(userId: string, dto: CreateDepartmentDto) {
    const member = await this.prisma.companyMember.findFirst({
      where: { 
        userId, 
        status: RecordStatus.ACTIVE,
        role: { in: [CompanyRole.ADMIN, CompanyRole.HR] }
      },
    });

    if (!member) {
      throw new UnauthorizedException('Access denied. Admin or HR role required.');
    }

    // Check if department name already exists
    const existingDept = await this.prisma.department.findFirst({
      where: {
        companyId: member.companyId,
        name: dto.name,
        status: RecordStatus.ACTIVE,
      },
    });

    if (existingDept) {
      throw new ConflictException('Department name already exists');
    }

    // Validate department head if provided
    let headId: string | null = null;
    if (dto.headId) {
      const head = await this.prisma.companyMember.findFirst({
        where: {
          id: dto.headId,
          companyId: member.companyId,
          status: RecordStatus.ACTIVE,
          role: { in: [CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN] },
        },
      });

      if (!head) {
        throw new BadRequestException('Invalid department head');
      }
      headId = head.id;
    }

    const department = await this.prisma.department.create({
      data: {
        companyId: member.companyId,
        name: dto.name,
        description: dto.description,
        headId,
        status: RecordStatus.ACTIVE,
      },
    });

    return {
      message: 'Department created successfully',
      department,
    };
  }

  // Update department
  async updateDepartment(userId: string, departmentId: string, dto: UpdateDepartmentDto) {
    const member = await this.prisma.companyMember.findFirst({
      where: { 
        userId, 
        status: RecordStatus.ACTIVE,
        role: { in: [CompanyRole.ADMIN, CompanyRole.HR] }
      },
    });

    if (!member) {
      throw new UnauthorizedException('Access denied. Admin or HR role required.');
    }

    const department = await this.prisma.department.findFirst({
      where: {
        id: departmentId,
        companyId: member.companyId,
        status: RecordStatus.ACTIVE,
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    // Check name uniqueness if name is being updated
    if (dto.name && dto.name !== department.name) {
      const existingDept = await this.prisma.department.findFirst({
        where: {
          companyId: member.companyId,
          name: dto.name,
          status: RecordStatus.ACTIVE,
          id: { not: departmentId },
        },
      });

      if (existingDept) {
        throw new ConflictException('Department name already exists');
      }
    }

    // Validate department head if provided
    let headId: string | null = dto.headId || null;
    if (dto.headId) {
      const head = await this.prisma.companyMember.findFirst({
        where: {
          id: dto.headId,
          companyId: member.companyId,
          status: RecordStatus.ACTIVE,
          role: { in: [CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN] },
        },
      });

      if (!head) {
        throw new BadRequestException('Invalid department head');
      }
    }

    const updatedDepartment = await this.prisma.department.update({
      where: { id: departmentId },
      data: {
        name: dto.name,
        description: dto.description,
        headId,
        updatedAt: new Date(),
      },
    });

    return {
      message: 'Department updated successfully',
      department: updatedDepartment,
    };
  }

  // Delete department
  async deleteDepartment(userId: string, departmentId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { 
        userId, 
        status: RecordStatus.ACTIVE,
        role: { in: [CompanyRole.ADMIN, CompanyRole.HR] }
      },
    });

    if (!member) {
      throw new UnauthorizedException('Access denied. Admin or HR role required.');
    }

    const department = await this.prisma.department.findFirst({
      where: {
        id: departmentId,
        companyId: member.companyId,
        status: RecordStatus.ACTIVE,
      },
      include: {
        _count: { select: { members: true } },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    if (department._count.members > 0) {
      throw new BadRequestException('Cannot delete department with active members');
    }

    await this.prisma.department.update({
      where: { id: departmentId },
      data: { status: RecordStatus.SUSPENDED },
    });

    return { message: 'Department deleted successfully' };
  }

  // Get potential department heads (managers, HR, admins)
  async getPotentialHeads(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
    });

    if (!member) {
      throw new UnauthorizedException('Company membership not found');
    }

    const potentialHeads = await this.prisma.companyMember.findMany({
      where: {
        companyId: member.companyId,
        status: RecordStatus.ACTIVE,
        role: { in: [CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN] },
      },
      include: {
        user: {
          select: { email: true },
        },
        department: {
          select: { name: true },
        },
      },
      orderBy: { user: { email: 'asc' } },
    });

    return potentialHeads.map(head => ({
      id: head.id,
      email: head.user.email,
      role: head.role,
      jobTitle: head.jobTitle,
      department: head.department?.name,
    }));
  }
}