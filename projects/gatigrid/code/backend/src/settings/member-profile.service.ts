import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { UpdateMemberProfileDto } from './dto/update-member-profile.dto';
import { CompanyMember } from '@prisma/client';

@Injectable()
export class MemberProfileService {
  constructor(private prisma: PrismaService) {}

  async getMemberProfile(userId: string, companyId: string): Promise<CompanyMember | null> {
    return await this.prisma.companyMember.findFirst({
      where: {
        userId,
        companyId,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async updateMemberProfile(
    userId: string,
    companyId: string,
    updateDto: UpdateMemberProfileDto,
  ): Promise<CompanyMember> {
    // Find the company member record
    const member = await this.prisma.companyMember.findFirst({
      where: {
        userId,
        companyId,
        status: 'ACTIVE',
      },
    });

    if (!member) {
      throw new NotFoundException('Company member not found');
    }

    // Update the member profile
    return await this.prisma.companyMember.update({
      where: { id: member.id },
      data: {
        bio: updateDto.bio !== undefined ? updateDto.bio : member.bio,
        phoneNumber: updateDto.phoneNumber !== undefined ? updateDto.phoneNumber : member.phoneNumber,
        linkedinUrl: updateDto.linkedinUrl !== undefined ? updateDto.linkedinUrl : member.linkedinUrl,
        githubUrl: updateDto.githubUrl !== undefined ? updateDto.githubUrl : member.githubUrl,
        personalWebsite: updateDto.personalWebsite !== undefined ? updateDto.personalWebsite : member.personalWebsite,
        address: updateDto.address !== undefined ? updateDto.address : member.address,
        city: updateDto.city !== undefined ? updateDto.city : member.city,
        country: updateDto.country !== undefined ? updateDto.country : member.country,
        timezone: updateDto.timezone !== undefined ? updateDto.timezone : member.timezone,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async getMembersByCompany(companyId: string): Promise<CompanyMember[]> {
    return await this.prisma.companyMember.findMany({
      where: {
        companyId,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { user: { firstName: 'asc' } },
        { user: { lastName: 'asc' } },
      ],
    });
  }
}