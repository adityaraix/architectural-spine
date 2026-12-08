import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateCompanySettingsDto, UpdateCompanySettingsDto } from './dto/company-settings.dto';
import { CompanySettings } from '@prisma/client';

@Injectable()
export class CompanySettingsService {
  constructor(private prisma: PrismaService) {}

  async create(companyId: string, createDto: CreateCompanySettingsDto): Promise<CompanySettings> {
    // Validate working hours if provided
    if (createDto.workingHours) {
      this.validateWorkingHours(createDto.workingHours);
    }

    try {
      return await this.prisma.companySettings.create({
        data: {
          companyId,
          workingHours: createDto.workingHours as any,
          timezone: createDto.timezone,
          branding: createDto.branding as any,
          policies: createDto.policies as any,
          localization: createDto.localization as any,
          notifications: createDto.notifications as any,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Company settings already exist for this company');
      }
      throw error;
    }
  }

  async findByCompanyId(companyId: string): Promise<CompanySettings | null> {
    return await this.prisma.companySettings.findUnique({
      where: { companyId },
    });
  }

  async update(companyId: string, updateDto: UpdateCompanySettingsDto): Promise<CompanySettings> {
    // Validate working hours if provided
    if (updateDto.workingHours) {
      this.validateWorkingHours(updateDto.workingHours);
    }

    const existingSettings = await this.findByCompanyId(companyId);
    if (!existingSettings) {
      throw new NotFoundException('Company settings not found');
    }

    return await this.prisma.companySettings.update({
      where: { companyId },
      data: {
        workingHours: updateDto.workingHours as any,
        timezone: updateDto.timezone,
        branding: updateDto.branding as any,
        policies: updateDto.policies as any,
        localization: updateDto.localization as any,
        notifications: updateDto.notifications as any,
      },
    });
  }

  async delete(companyId: string): Promise<void> {
    const existingSettings = await this.findByCompanyId(companyId);
    if (!existingSettings) {
      throw new NotFoundException('Company settings not found');
    }

    await this.prisma.companySettings.delete({
      where: { companyId },
    });
  }

  async getOrCreateDefault(companyId: string): Promise<CompanySettings> {
    let settings = await this.findByCompanyId(companyId);
    
    if (!settings) {
      // Create default settings
      settings = await this.create(companyId, {
        timezone: 'UTC',
        workingHours: {
          monday: { start: '09:00', end: '17:00', enabled: true },
          tuesday: { start: '09:00', end: '17:00', enabled: true },
          wednesday: { start: '09:00', end: '17:00', enabled: true },
          thursday: { start: '09:00', end: '17:00', enabled: true },
          friday: { start: '09:00', end: '17:00', enabled: true },
          saturday: { start: '09:00', end: '17:00', enabled: false },
          sunday: { start: '09:00', end: '17:00', enabled: false },
        },
        branding: {
          primaryColor: '#3B82F6',
          secondaryColor: '#1E40AF',
          logo: null,
          companyName: null,
        },
        policies: {
          leaveApprovalRequired: true,
          attendanceTrackingEnabled: true,
          projectManagementEnabled: true,
        },
        localization: {
          dateFormat: 'YYYY-MM-DD',
          timeFormat: '24h',
          currency: 'USD',
          language: 'en',
        },
        notifications: {
          emailEnabled: true,
          pushEnabled: true,
          smsEnabled: false,
        },
      });
    }

    return settings;
  }

  private validateWorkingHours(workingHours: any): void {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    for (const day of days) {
      if (workingHours[day]) {
        const dayConfig = workingHours[day];
        
        if (dayConfig.enabled && (!dayConfig.start || !dayConfig.end)) {
          throw new BadRequestException(`Working hours for ${day} must include start and end times when enabled`);
        }
        
        if (dayConfig.start && dayConfig.end) {
          const startTime = this.parseTime(dayConfig.start);
          const endTime = this.parseTime(dayConfig.end);
          
          if (startTime >= endTime) {
            throw new BadRequestException(`End time must be after start time for ${day}`);
          }
        }
      }
    }
  }

  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  async updateBranding(companyId: string, branding: any): Promise<CompanySettings> {
    const settings = await this.getOrCreateDefault(companyId);
    
    return await this.prisma.companySettings.update({
      where: { companyId },
      data: {
        branding: {
          ...(settings.branding as any || {}),
          ...branding,
        },
      },
    });
  }

  async updatePolicies(companyId: string, policies: any): Promise<CompanySettings> {
    const settings = await this.getOrCreateDefault(companyId);
    
    return await this.prisma.companySettings.update({
      where: { companyId },
      data: {
        policies: {
          ...(settings.policies as any || {}),
          ...policies,
        },
      },
    });
  }

  async updateLocalization(companyId: string, localization: any): Promise<CompanySettings> {
    const settings = await this.getOrCreateDefault(companyId);
    
    return await this.prisma.companySettings.update({
      where: { companyId },
      data: {
        localization: {
          ...(settings.localization as any || {}),
          ...localization,
        },
      },
    });
  }

  async updateNotifications(companyId: string, notifications: any): Promise<CompanySettings> {
    const settings = await this.getOrCreateDefault(companyId);
    
    return await this.prisma.companySettings.update({
      where: { companyId },
      data: {
        notifications: {
          ...(settings.notifications as any || {}),
          ...notifications,
        },
      },
    });
  }
}