import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { EmailService } from '../common/services/email.service';
import { CreateInviteDto } from './dto/create-invite.dto';
import { InviteStatus, CompanyRole, RecordStatus } from '@prisma/client';
import { randomBytes } from 'crypto';
import { hashPassword } from '../common/utils/password.util';

@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async createInvite(inviterUserId: string, dto: CreateInviteDto) {
    const inviter = await this.prisma.companyMember.findFirst({
      where: { userId: inviterUserId, status: RecordStatus.ACTIVE },
      include: { company: true },
    });

    if (!inviter) throw new UnauthorizedException('No company membership');

    if (inviter.role !== CompanyRole.ADMIN && inviter.role !== CompanyRole.HR) {
      throw new UnauthorizedException('Only Admin / HR can invite');
    }

    // Validate email domain matches company domain
    const emailDomain = dto.email.split('@')[1];
    if (emailDomain !== inviter.company.emailDomain) {
      throw new BadRequestException('Email domain must match company domain');
    }

    // Check for duplicate pending invites
    const duplicate = await this.prisma.invite.findFirst({
      where: { email: dto.email, companyId: inviter.companyId, status: InviteStatus.PENDING },
    });
    if (duplicate) throw new BadRequestException('Invite already sent to this email');

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingUser) throw new BadRequestException('User already exists with this email');

    // Validate manager if provided
    let managerId: string | null = null;
    if (dto.managerMemberId) {
      const manager = await this.prisma.companyMember.findFirst({
        where: { 
          id: dto.managerMemberId,
          companyId: inviter.companyId,
          status: RecordStatus.ACTIVE,
          role: { in: [CompanyRole.MANAGER, CompanyRole.HR, CompanyRole.ADMIN] }
        },
      });

      if (!manager) {
        throw new BadRequestException('Invalid manager');
      }
      managerId = manager.id;
    }

    // Validate department if provided
    if (dto.departmentId) {
      const department = await this.prisma.department.findFirst({
        where: {
          id: dto.departmentId,
          companyId: inviter.companyId,
          status: RecordStatus.ACTIVE,
        },
      });

      if (!department) {
        throw new BadRequestException('Invalid department');
      }
    }

    const token = randomBytes(32).toString('hex');
    const tempPassword = randomBytes(12).toString('hex');

    const invite = await this.prisma.invite.create({
      data: {
        companyId: inviter.companyId,
        departmentId: dto.departmentId,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role,
        jobTitle: dto.jobTitle,
        managerMemberId: managerId,
        token,
        tempPasswordHash: await hashPassword(tempPassword),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), // 7 days
      },
    });

    // Send invitation email
    const acceptUrl = `${process.env.FRONTEND_URL || 'http://localhost:8080'}/invites/accept/${invite.token}`;
    
    try {
      await this.emailService.sendInvitationEmail(
        dto.email,
        dto.firstName,
        dto.lastName,
        inviter.company.name,
        acceptUrl,
        tempPassword,
        dto.role,
      );
    } catch (error) {
      console.error('Failed to send invitation email:', error);
      // Don't fail the invite creation if email fails
    }

    return {
      message: 'Invitation sent successfully',
      inviteId: invite.id,
      email: dto.email,
      role: invite.role,
      tempPassword, // In production, this should be sent via email only
      expiresAt: invite.expiresAt,
      acceptUrl,
    };
  }

  async getInvites(userId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
    });

    if (!member) throw new UnauthorizedException('No company membership');

    if (member.role !== CompanyRole.ADMIN && member.role !== CompanyRole.HR) {
      throw new UnauthorizedException('Only Admin / HR can view invites');
    }

    const invites = await this.prisma.invite.findMany({
      where: { companyId: member.companyId },
      include: {
        manager: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return invites.map(invite => ({
      id: invite.id,
      email: invite.email,
      firstName: invite.firstName,
      lastName: invite.lastName,
      role: invite.role,
      jobTitle: invite.jobTitle,
      status: invite.status,
      manager: invite.manager ? {
        id: invite.manager.id,
        email: invite.manager.user.email,
      } : null,
      expiresAt: invite.expiresAt,
      createdAt: invite.createdAt,
    }));
  }

  async resendInvite(userId: string, inviteId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
      include: { company: true },
    });

    if (!member) throw new UnauthorizedException('No company membership');

    if (member.role !== CompanyRole.ADMIN && member.role !== CompanyRole.HR) {
      throw new UnauthorizedException('Only Admin / HR can resend invites');
    }

    const invite = await this.prisma.invite.findFirst({
      where: {
        id: inviteId,
        companyId: member.companyId,
        status: InviteStatus.PENDING,
      },
    });

    if (!invite) throw new NotFoundException('Invite not found or already used');

    // Generate new token and extend expiry
    const newToken = randomBytes(32).toString('hex');
    const newExpiry = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

    await this.prisma.invite.update({
      where: { id: inviteId },
      data: {
        token: newToken,
        expiresAt: newExpiry,
      },
    });

    // Send new invitation email
    const acceptUrl = `${process.env.FRONTEND_URL || 'http://localhost:8080'}/invites/accept/${newToken}`;
    
    try {
      await this.emailService.sendInvitationEmail(
        invite.email,
        invite.firstName,
        invite.lastName,
        member.company.name,
        acceptUrl,
        'Please use your temporary password from the original invitation',
        invite.role,
      );
    } catch (error) {
      console.error('Failed to resend invitation email:', error);
    }

    return {
      message: 'Invitation resent successfully',
      email: invite.email,
      expiresAt: newExpiry,
    };
  }

  async cancelInvite(userId: string, inviteId: string) {
    const member = await this.prisma.companyMember.findFirst({
      where: { userId, status: RecordStatus.ACTIVE },
    });

    if (!member) throw new UnauthorizedException('No company membership');

    if (member.role !== CompanyRole.ADMIN && member.role !== CompanyRole.HR) {
      throw new UnauthorizedException('Only Admin / HR can cancel invites');
    }

    const invite = await this.prisma.invite.findFirst({
      where: {
        id: inviteId,
        companyId: member.companyId,
        status: InviteStatus.PENDING,
      },
    });

    if (!invite) throw new NotFoundException('Invite not found or already used');

    await this.prisma.invite.update({
      where: { id: inviteId },
      data: { status: InviteStatus.EXPIRED },
    });

    return { message: 'Invitation cancelled successfully' };
  }

  async getInviteDetails(token: string) {
    const invite = await this.prisma.invite.findFirst({
      where: { token },
      include: {
        company: {
          select: {
            name: true,
            emailDomain: true,
          },
        },
      },
    });

    if (!invite) throw new NotFoundException('Invite not found');

    if (invite.status !== InviteStatus.PENDING) {
      throw new BadRequestException('Invite is no longer valid');
    }

    if (invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    return {
      email: invite.email,
      firstName: invite.firstName,
      lastName: invite.lastName,
      role: invite.role,
      jobTitle: invite.jobTitle,
      companyName: invite.company.name,
      expiresAt: invite.expiresAt,
    };
  }

  async acceptInvite(token: string) {
    const invite = await this.prisma.invite.findUnique({ 
      where: { token },
      include: { company: true },
    });

    if (!invite || invite.status !== InviteStatus.PENDING) {
      throw new BadRequestException('Invalid or expired invite');
    }

    if (invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({ 
      where: { email: invite.email } 
    });
    
    if (existingUser) {
      throw new BadRequestException('User already exists with this email');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email: invite.email,
          firstName: invite.firstName,
          lastName: invite.lastName,
          password: invite.tempPasswordHash,
          status: RecordStatus.ACTIVE,
          emailVerified: true, // Auto-verify invited users
        },
      });

      // Create company member
      await tx.companyMember.create({
        data: {
          userId: user.id,
          companyId: invite.companyId,
          departmentId: invite.departmentId,
          role: invite.role,
          jobTitle: invite.jobTitle,
          managerId: invite.managerMemberId,
          status: RecordStatus.ACTIVE,
          joinDate: new Date(),
        },
      });

      // Mark invite as used
      await tx.invite.update({
        where: { id: invite.id },
        data: { status: InviteStatus.USED },
      });

      return {
        message: 'Account created successfully! You can now log in.',
        email: user.email,
        companyName: invite.company.name,
        role: invite.role,
      };
    });
  }
}
