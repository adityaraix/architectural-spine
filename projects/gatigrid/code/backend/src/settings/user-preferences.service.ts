import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateUserPreferencesDto, UpdateUserPreferencesDto } from './dto/user-preferences.dto';
import { UserPreferences } from '@prisma/client';
import { CompanySettingsService } from './company-settings.service';

@Injectable()
export class UserPreferencesService {
  constructor(
    private prisma: PrismaService,
    private companySettingsService: CompanySettingsService,
  ) {}

  async create(userId: string, createDto: CreateUserPreferencesDto): Promise<UserPreferences> {
    try {
      return await this.prisma.userPreferences.create({
        data: {
          userId,
          language: createDto.language,
          timezone: createDto.timezone,
          dateFormat: createDto.dateFormat,
          notifications: createDto.notifications as any,
          dashboard: createDto.dashboard as any,
          theme: createDto.theme as any,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('User preferences already exist for this user');
      }
      throw error;
    }
  }

  async findByUserId(userId: string): Promise<UserPreferences | null> {
    return await this.prisma.userPreferences.findUnique({
      where: { userId },
    });
  }

  async update(userId: string, updateDto: UpdateUserPreferencesDto): Promise<UserPreferences> {
    let existingPreferences = await this.findByUserId(userId);
    
    // If preferences don't exist, create them first with defaults
    if (!existingPreferences) {
      existingPreferences = await this.getOrCreateWithDefaults(userId);
    }

    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        language: updateDto.language || existingPreferences.language,
        timezone: updateDto.timezone !== undefined ? updateDto.timezone : existingPreferences.timezone,
        dateFormat: updateDto.dateFormat || existingPreferences.dateFormat,
        notifications: updateDto.notifications ? updateDto.notifications as any : existingPreferences.notifications,
        dashboard: updateDto.dashboard ? updateDto.dashboard as any : existingPreferences.dashboard,
        theme: updateDto.theme ? updateDto.theme as any : existingPreferences.theme,
      },
    });
  }

  async delete(userId: string): Promise<void> {
    const existingPreferences = await this.findByUserId(userId);
    if (!existingPreferences) {
      throw new NotFoundException('User preferences not found');
    }

    await this.prisma.userPreferences.delete({
      where: { userId },
    });
  }

  async getOrCreateWithDefaults(userId: string): Promise<UserPreferences> {
    let preferences = await this.findByUserId(userId);
    
    if (!preferences) {
      // Get user's company to inherit defaults
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          memberships: {
            include: {
              company: true,
            },
            take: 1, // Get the first company membership
          },
        },
      });

      let companyDefaults = {};
      if (user?.memberships?.[0]?.company) {
        const companySettings = await this.companySettingsService.findByCompanyId(
          user.memberships[0].company.id
        );
        
        if (companySettings?.localization) {
          const localization = companySettings.localization as any;
          companyDefaults = {
            language: localization.language || 'en',
            dateFormat: localization.dateFormat || 'YYYY-MM-DD',
            timezone: companySettings.timezone || null,
          };
        }
      }

      // Create default preferences with company inheritance
      preferences = await this.create(userId, {
        language: (companyDefaults as any).language || 'en',
        timezone: (companyDefaults as any).timezone || null,
        dateFormat: (companyDefaults as any).dateFormat || 'YYYY-MM-DD',
        notifications: {
          email: true,
          push: true,
          sms: false,
          leaveRequests: true,
          projectUpdates: true,
          attendanceReminders: true,
          holidayNotifications: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['attendance', 'leaves', 'projects', 'holidays'],
          compactMode: false,
          showWelcomeMessage: true,
        },
        theme: {
          mode: 'light',
          primaryColor: '#3B82F6',
          fontSize: 'medium',
          sidebarCollapsed: false,
        },
      });
    }

    return preferences;
  }

  async updateNotifications(userId: string, notifications: any): Promise<UserPreferences> {
    const preferences = await this.getOrCreateWithDefaults(userId);
    
    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        notifications: {
          ...(preferences.notifications as any || {}),
          ...notifications,
        },
      },
    });
  }

  async updateDashboard(userId: string, dashboard: any): Promise<UserPreferences> {
    const preferences = await this.getOrCreateWithDefaults(userId);
    
    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        dashboard: {
          ...(preferences.dashboard as any || {}),
          ...dashboard,
        },
      },
    });
  }

  async updateTheme(userId: string, theme: any): Promise<UserPreferences> {
    const preferences = await this.getOrCreateWithDefaults(userId);
    
    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        theme: {
          ...(preferences.theme as any || {}),
          ...theme,
        },
      },
    });
  }

  async resetToDefaults(userId: string): Promise<UserPreferences> {
    // Delete existing preferences
    const existingPreferences = await this.findByUserId(userId);
    if (existingPreferences) {
      await this.delete(userId);
    }

    // Create new preferences with defaults (will inherit from company)
    return await this.getOrCreateWithDefaults(userId);
  }

  async updateLanguageAndLocalization(userId: string, language: string, dateFormat?: string): Promise<UserPreferences> {
    const preferences = await this.getOrCreateWithDefaults(userId);
    
    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        language,
        dateFormat: dateFormat || preferences.dateFormat,
      },
    });
  }

  async bulkUpdatePreferences(userId: string, updates: Partial<UpdateUserPreferencesDto>): Promise<UserPreferences> {
    const preferences = await this.getOrCreateWithDefaults(userId);
    
    return await this.prisma.userPreferences.update({
      where: { userId },
      data: {
        language: updates.language || preferences.language,
        timezone: updates.timezone !== undefined ? updates.timezone : preferences.timezone,
        dateFormat: updates.dateFormat || preferences.dateFormat,
        notifications: updates.notifications ? {
          ...(preferences.notifications as any || {}),
          ...updates.notifications,
        } : preferences.notifications,
        dashboard: updates.dashboard ? {
          ...(preferences.dashboard as any || {}),
          ...updates.dashboard,
        } : preferences.dashboard,
        theme: updates.theme ? {
          ...(preferences.theme as any || {}),
          ...updates.theme,
        } : preferences.theme,
      },
    });
  }

  async getPreferencesWithCompanyDefaults(userId: string): Promise<{
    preferences: UserPreferences;
    companyDefaults: any;
    isInherited: boolean;
  }> {
    const preferences = await this.findByUserId(userId);
    
    // Get company defaults
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            company: true,
          },
          take: 1,
        },
      },
    });

    let companyDefaults = {};
    if (user?.memberships?.[0]?.company) {
      const companySettings = await this.companySettingsService.findByCompanyId(
        user.memberships[0].company.id
      );
      
      if (companySettings) {
        companyDefaults = {
          language: (companySettings.localization as any)?.language || 'en',
          dateFormat: (companySettings.localization as any)?.dateFormat || 'YYYY-MM-DD',
          timezone: companySettings.timezone || null,
          notifications: (companySettings.notifications as any) || {},
        };
      }
    }

    return {
      preferences: preferences || await this.getOrCreateWithDefaults(userId),
      companyDefaults,
      isInherited: !preferences, // If no preferences exist, they're inherited
    };
  }
}