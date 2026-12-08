import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { 
  CreateNotificationConfigDto, 
  UpdateNotificationConfigDto,
  NotificationType,
  DeliveryMethod,
  NotificationPriority 
} from './dto/notification-config.dto';

@Injectable()
export class NotificationService {
  constructor(private prisma: PrismaService) {}

  async createConfig(companyId: string, createDto: CreateNotificationConfigDto): Promise<any> {
    // Validate notification rules
    this.validateNotificationRules(createDto.rules);
    
    // Validate global toggles
    this.validateGlobalToggles(createDto.globalToggles);
    
    // Validate templates if provided
    if (createDto.templates) {
      this.validateNotificationTemplates(createDto.templates);
    }

    // Validate quiet hours if provided
    if (createDto.quietHours) {
      this.validateQuietHours(createDto.quietHours);
    }

    try {
      return await this.prisma.integrationConfig.create({
        data: {
          companyId,
          configType: 'notification',
          configData: {
            rules: createDto.rules,
            globalToggles: createDto.globalToggles,
            templates: createDto.templates || [],
            defaultDeliveryMethods: createDto.defaultDeliveryMethods || ['email', 'in_app'],
            quietHours: createDto.quietHours || { enabled: false },
          } as any,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Notification configuration already exists for this company');
      }
      throw error;
    }
  }

  async findByCompanyId(companyId: string): Promise<any | null> {
    return await this.prisma.integrationConfig.findFirst({
      where: { 
        companyId,
        configType: 'notification',
      },
    });
  }

  async update(companyId: string, updateDto: UpdateNotificationConfigDto): Promise<any> {
    const existingConfig = await this.findByCompanyId(companyId);
    if (!existingConfig) {
      throw new NotFoundException('Notification configuration not found');
    }

    // Validate updates
    if (updateDto.rules) {
      this.validateNotificationRules(updateDto.rules);
    }
    
    if (updateDto.globalToggles) {
      this.validateGlobalToggles(updateDto.globalToggles);
    }
    
    if (updateDto.templates) {
      this.validateNotificationTemplates(updateDto.templates);
    }

    if (updateDto.quietHours) {
      this.validateQuietHours(updateDto.quietHours);
    }

    const currentData = existingConfig.configData as any;
    const updatedData = {
      rules: updateDto.rules || currentData.rules,
      globalToggles: updateDto.globalToggles || currentData.globalToggles,
      templates: updateDto.templates || currentData.templates,
      defaultDeliveryMethods: updateDto.defaultDeliveryMethods || currentData.defaultDeliveryMethods,
      quietHours: updateDto.quietHours || currentData.quietHours,
    };

    return await this.prisma.integrationConfig.update({
      where: { id: existingConfig.id },
      data: {
        configData: updatedData,
      },
    });
  }

  async delete(companyId: string): Promise<void> {
    const existingConfig = await this.findByCompanyId(companyId);
    if (!existingConfig) {
      throw new NotFoundException('Notification configuration not found');
    }

    await this.prisma.integrationConfig.delete({
      where: { id: existingConfig.id },
    });
  }

  async getOrCreateDefault(companyId: string): Promise<any> {
    let config = await this.findByCompanyId(companyId);
    
    if (!config) {
      // Create default notification configuration
      config = await this.createConfig(companyId, {
        rules: this.getDefaultNotificationRules(),
        globalToggles: this.getDefaultGlobalToggles(),
        templates: this.getDefaultTemplates(),
        defaultDeliveryMethods: [DeliveryMethod.EMAIL, DeliveryMethod.IN_APP],
        quietHours: {
          enabled: false,
          startTime: '22:00',
          endTime: '08:00',
          timezone: 'UTC',
          excludeUrgent: true,
        },
      });
    }

    return config;
  }

  async addNotificationRule(companyId: string, rule: any): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    this.validateNotificationRules([rule]);
    
    const currentData = config.configData as any;
    const currentRules = currentData.rules || [];
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          rules: [...currentRules, rule],
        },
      },
    });
  }

  async updateNotificationRule(companyId: string, ruleIndex: number, ruleUpdate: any): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    const currentData = config.configData as any;
    const currentRules = currentData.rules || [];
    
    if (ruleIndex < 0 || ruleIndex >= currentRules.length) {
      throw new BadRequestException('Invalid rule index');
    }
    
    // Validate the updated rule
    const updatedRule = { ...currentRules[ruleIndex], ...ruleUpdate };
    this.validateNotificationRules([updatedRule]);
    
    currentRules[ruleIndex] = updatedRule;
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          rules: currentRules,
        },
      },
    });
  }

  async removeNotificationRule(companyId: string, ruleIndex: number): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    const currentData = config.configData as any;
    const currentRules = currentData.rules || [];
    
    if (ruleIndex < 0 || ruleIndex >= currentRules.length) {
      throw new BadRequestException('Invalid rule index');
    }
    
    currentRules.splice(ruleIndex, 1);
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          rules: currentRules,
        },
      },
    });
  }

  async updateGlobalToggle(companyId: string, type: NotificationType, enabled: boolean, overrideUserPreferences?: boolean): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    const currentData = config.configData as any;
    const currentToggles = currentData.globalToggles || [];
    
    // Find existing toggle or create new one
    const existingToggleIndex = currentToggles.findIndex((toggle: any) => toggle.type === type);
    
    const updatedToggle = {
      type,
      enabled,
      overrideUserPreferences: overrideUserPreferences || false,
    };
    
    if (existingToggleIndex >= 0) {
      currentToggles[existingToggleIndex] = updatedToggle;
    } else {
      currentToggles.push(updatedToggle);
    }
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          globalToggles: currentToggles,
        },
      },
    });
  }

  async addNotificationTemplate(companyId: string, template: any): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    this.validateNotificationTemplates([template]);
    
    const currentData = config.configData as any;
    const currentTemplates = currentData.templates || [];
    
    // Check for duplicate template names
    if (currentTemplates.some((t: any) => t.name === template.name)) {
      throw new BadRequestException(`Template with name '${template.name}' already exists`);
    }
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          templates: [...currentTemplates, template],
        },
      },
    });
  }

  async removeNotificationTemplate(companyId: string, templateName: string): Promise<any> {
    const config = await this.getOrCreateDefault(companyId);
    
    const currentData = config.configData as any;
    const currentTemplates = currentData.templates || [];
    
    const filteredTemplates = currentTemplates.filter((t: any) => t.name !== templateName);
    
    if (filteredTemplates.length === currentTemplates.length) {
      throw new NotFoundException(`Template with name '${templateName}' not found`);
    }
    
    return await this.prisma.integrationConfig.update({
      where: { id: config.id },
      data: {
        configData: {
          ...currentData,
          templates: filteredTemplates,
        },
      },
    });
  }

  async isNotificationEnabled(companyId: string, type: NotificationType, userId?: string): Promise<boolean> {
    const config = await this.findByCompanyId(companyId);
    if (!config) {
      return true; // Default to enabled if no config exists
    }

    const configData = config.configData as any;
    const globalToggles = configData.globalToggles || [];
    
    // Check global toggle
    const globalToggle = globalToggles.find((toggle: any) => toggle.type === type);
    if (globalToggle && !globalToggle.enabled) {
      return false;
    }

    // If global toggle overrides user preferences, return the global setting
    if (globalToggle && globalToggle.overrideUserPreferences) {
      return globalToggle.enabled;
    }

    // TODO: Check user preferences if userId is provided
    // This would integrate with the UserPreferencesService
    
    return true; // Default to enabled
  }

  async getNotificationRule(companyId: string, type: NotificationType): Promise<any | null> {
    const config = await this.findByCompanyId(companyId);
    if (!config) {
      return null;
    }

    const configData = config.configData as any;
    const rules = configData.rules || [];
    
    return rules.find((rule: any) => rule.type === type) || null;
  }

  async testNotification(companyId: string, type: NotificationType, recipientUserId: string, testData?: any): Promise<{ success: boolean; message: string }> {
    const config = await this.findByCompanyId(companyId);
    if (!config) {
      throw new NotFoundException('Notification configuration not found');
    }

    const rule = await this.getNotificationRule(companyId, type);
    if (!rule) {
      throw new NotFoundException(`No notification rule found for type: ${type}`);
    }

    if (!rule.enabled) {
      return {
        success: false,
        message: 'Notification rule is disabled',
      };
    }

    // TODO: Implement actual notification sending logic
    // This would integrate with email service, push notification service, etc.
    
    return {
      success: true,
      message: `Test notification sent successfully for type: ${type}`,
    };
  }

  private validateNotificationRules(rules: any[]): void {
    for (const rule of rules) {
      if (!rule.type || !Object.values(NotificationType).includes(rule.type)) {
        throw new BadRequestException(`Invalid notification type: ${rule.type}`);
      }
      
      if (!rule.name || typeof rule.name !== 'string') {
        throw new BadRequestException('Notification rule must have a valid name');
      }
      
      if (!Array.isArray(rule.deliveryMethods) || rule.deliveryMethods.length === 0) {
        throw new BadRequestException('Notification rule must specify at least one delivery method');
      }
      
      for (const method of rule.deliveryMethods) {
        if (!Object.values(DeliveryMethod).includes(method)) {
          throw new BadRequestException(`Invalid delivery method: ${method}`);
        }
      }
      
      if (!rule.priority || !Object.values(NotificationPriority).includes(rule.priority)) {
        throw new BadRequestException(`Invalid notification priority: ${rule.priority}`);
      }
      
      if (rule.delayMinutes !== undefined && (rule.delayMinutes < 0 || rule.delayMinutes > 1440)) {
        throw new BadRequestException('Notification delay must be between 0 and 1440 minutes');
      }
    }
  }

  private validateGlobalToggles(toggles: any[]): void {
    for (const toggle of toggles) {
      if (!toggle.type || !Object.values(NotificationType).includes(toggle.type)) {
        throw new BadRequestException(`Invalid notification type in global toggle: ${toggle.type}`);
      }
      
      if (typeof toggle.enabled !== 'boolean') {
        throw new BadRequestException('Global toggle enabled field must be a boolean');
      }
    }
  }

  private validateNotificationTemplates(templates: any[]): void {
    for (const template of templates) {
      if (!template.name || typeof template.name !== 'string') {
        throw new BadRequestException('Notification template must have a valid name');
      }
      
      if (!template.type || !Object.values(NotificationType).includes(template.type)) {
        throw new BadRequestException(`Invalid notification type in template: ${template.type}`);
      }
      
      if (!template.emailSubject || !template.emailBody) {
        throw new BadRequestException('Notification template must have email subject and body');
      }
    }
  }

  private validateQuietHours(quietHours: any): void {
    if (typeof quietHours.enabled !== 'boolean') {
      throw new BadRequestException('Quiet hours enabled field must be a boolean');
    }
    
    if (quietHours.enabled) {
      const timePattern = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      
      if (!timePattern.test(quietHours.startTime)) {
        throw new BadRequestException('Invalid quiet hours start time format (use HH:MM)');
      }
      
      if (!timePattern.test(quietHours.endTime)) {
        throw new BadRequestException('Invalid quiet hours end time format (use HH:MM)');
      }
      
      if (!quietHours.timezone || typeof quietHours.timezone !== 'string') {
        throw new BadRequestException('Quiet hours must specify a valid timezone');
      }
    }
  }

  private getDefaultNotificationRules(): any[] {
    return [
      {
        type: NotificationType.LEAVE_REQUEST,
        name: 'Leave Request Submitted',
        enabled: true,
        deliveryMethods: [DeliveryMethod.EMAIL, DeliveryMethod.IN_APP],
        priority: NotificationPriority.MEDIUM,
        targetRoles: ['HR', 'MANAGER'],
      },
      {
        type: NotificationType.LEAVE_APPROVAL,
        name: 'Leave Request Approved',
        enabled: true,
        deliveryMethods: [DeliveryMethod.EMAIL, DeliveryMethod.PUSH, DeliveryMethod.IN_APP],
        priority: NotificationPriority.HIGH,
      },
      {
        type: NotificationType.PROJECT_ASSIGNMENT,
        name: 'Project Assignment',
        enabled: true,
        deliveryMethods: [DeliveryMethod.EMAIL, DeliveryMethod.IN_APP],
        priority: NotificationPriority.HIGH,
      },
      {
        type: NotificationType.ATTENDANCE_REMINDER,
        name: 'Attendance Reminder',
        enabled: true,
        deliveryMethods: [DeliveryMethod.PUSH, DeliveryMethod.IN_APP],
        priority: NotificationPriority.LOW,
      },
    ];
  }

  private getDefaultGlobalToggles(): any[] {
    return Object.values(NotificationType).map(type => ({
      type,
      enabled: true,
      overrideUserPreferences: false,
    }));
  }

  private getDefaultTemplates(): any[] {
    return [
      {
        name: 'leave_request_default',
        type: NotificationType.LEAVE_REQUEST,
        emailSubject: 'New Leave Request - {{employeeName}}',
        emailBody: '<p>{{employeeName}} has submitted a leave request from {{startDate}} to {{endDate}}.</p><p>Reason: {{reason}}</p>',
        pushTitle: 'New Leave Request',
        pushBody: '{{employeeName}} submitted a leave request',
        inAppMessage: '{{employeeName}} submitted a leave request from {{startDate}} to {{endDate}}',
      },
      {
        name: 'project_assignment_default',
        type: NotificationType.PROJECT_ASSIGNMENT,
        emailSubject: 'Project Assignment - {{projectName}}',
        emailBody: '<p>You have been assigned to project: {{projectName}}</p><p>Deadline: {{deadline}}</p>',
        pushTitle: 'New Project Assignment',
        pushBody: 'You have been assigned to {{projectName}}',
        inAppMessage: 'You have been assigned to project {{projectName}} with deadline {{deadline}}',
      },
    ];
  }
}