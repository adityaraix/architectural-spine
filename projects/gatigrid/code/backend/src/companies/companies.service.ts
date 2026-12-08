import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { RecordStatus, CompanyRole } from '@prisma/client';
import { RegisterCompanyDto } from './dto/register-company.dto';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  // platform controlled
  async createCompanyBySuperAdmin(
    name: string,
    emailDomain: string,
    adminEmail: string,
    adminPassword: string,
  ) {
    return this.createCompanyInternal(name, emailDomain, adminEmail, adminPassword);
  }

  // Public registration
  async registerCompany(dto: RegisterCompanyDto) {
    const domain = dto.email.split('@')[1];
    if (domain !== dto.emailDomain) {
      throw new BadRequestException('Email does not match company domain');
    }

    return this.createCompanyInternal(
      dto.companyName,
      dto.emailDomain,
      dto.email,
      dto.password,
    );
  }

  // Single internal implementation
  private async createCompanyInternal(
    companyName: string,
    emailDomain: string,
    adminEmail: string,
    adminPassword: string,
  ) {
    const existingDomain = await this.prisma.company.findFirst({
      where: { emailDomain },
    });

    if (existingDomain) {
      throw new ConflictException('Email domain already in use');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create user with email verification (this will validate company domain)
      const user = await this.authService.createUserWithEmailVerification(
        adminEmail,
        adminPassword,
        companyName,
      );

      const company = await tx.company.create({
        data: {
          name: companyName,
          emailDomain,
          status: RecordStatus.ACTIVE,
          onboardingComplete: false, // New companies need onboarding
        },
      });

      await tx.companyMember.create({
        data: {
          userId: user.id,
          companyId: company.id,
          role: CompanyRole.ADMIN,
          status: RecordStatus.ACTIVE,
          joinDate: new Date(),
        },
      });

      const isDevMode = process.env.NODE_ENV === 'development';
      
      return {
        message: isDevMode 
          ? 'Company registered successfully! Your account is ready - you can log in immediately (email verification is disabled in development mode).'
          : 'Company registered successfully! Please check your email and click the verification link to activate your account.',
        companyId: company.id,
        adminEmail: user.email,
        requiresEmailVerification: !isDevMode,
        requiresOnboarding: true,
      };
    });
  }

  // Get company profile
  async getCompanyProfile(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { 
        userId, 
        status: RecordStatus.ACTIVE,
        role: { in: [CompanyRole.ADMIN, CompanyRole.HR] }
      },
      include: {
        company: true,
      },
    });

    if (!member) {
      throw new UnauthorizedException('Access denied. Admin or HR role required.');
    }

    return {
      id: member.company.id,
      name: member.company.name,
      emailDomain: member.company.emailDomain,
      description: member.company.description,
      industry: member.company.industry,
      companySize: member.company.companySize,
      website: member.company.website,
      phone: member.company.phone,
      address: member.company.address,
      city: member.company.city,
      country: member.company.country,
      timezone: member.company.timezone,
      workingHours: member.company.workingHours,
      onboardingComplete: member.company.onboardingComplete,
      createdAt: member.company.createdAt,
      updatedAt: member.company.updatedAt,
    };
  }

  // Update company profile
  async updateCompanyProfile(userId: string, dto: UpdateCompanyProfileDto) {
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

    const updatedCompany = await this.prisma.company.update({
      where: { id: member.companyId },
      data: {
        ...dto,
        updatedAt: new Date(),
      },
    });

    return {
      message: 'Company profile updated successfully',
      company: updatedCompany,
    };
  }

  // Complete onboarding
  async completeOnboarding(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { 
        userId, 
        status: RecordStatus.ACTIVE,
        role: CompanyRole.ADMIN
      },
    });

    if (!member) {
      throw new UnauthorizedException('Access denied. Admin role required.');
    }

    await this.prisma.company.update({
      where: { id: member.companyId },
      data: { onboardingComplete: true },
    });

    return { message: 'Onboarding completed successfully' };
  }

  // Check onboarding status
  async getOnboardingStatus(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
      include: {
        company: {
          select: {
            onboardingComplete: true,
            name: true,
          },
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Company membership not found');
    }

    return {
      onboardingComplete: member.company.onboardingComplete,
      companyName: member.company.name,
      userRole: member.role,
    };
  }
}