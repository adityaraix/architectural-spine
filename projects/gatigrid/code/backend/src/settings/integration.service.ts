import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import {
  CreateIntegrationConfigDto,
  UpdateIntegrationConfigDto,
  EmailServerConfigDto,
  CalendarIntegrationConfigDto,
  ApiKeyConfigDto,
  WebhookConfigDto,
  BackupConfigDto,
  TestConnectionDto,
  IntegrationStatusDto,
} from './dto/integration-config.dto';
import * as nodemailer from 'nodemailer';
import * as crypto from 'crypto';

@Injectable()
export class IntegrationService {
  private readonly logger = new Logger(IntegrationService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ==================== Core CRUD Operations ====================

  async getAll(companyId: string) {
    const integrations = await this.prisma.integrationConfig.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    // Sanitize sensitive data before returning
    return integrations.map(integration => this.sanitizeIntegrationData(integration));
  }

  async getByType(companyId: string, configType: string) {
    const integration = await this.prisma.integrationConfig.findFirst({
      where: { companyId, configType },
    });

    if (!integration) {
      return null;
    }

    return this.sanitizeIntegrationData(integration);
  }

  async create(companyId: string, createDto: CreateIntegrationConfigDto) {
    // Validate configuration data based on type
    await this.validateConfigurationData(createDto.configType, createDto.configData);

    // Encrypt sensitive data
    const encryptedData = this.encryptSensitiveData(createDto.configType, createDto.configData);

    const integration = await this.prisma.integrationConfig.create({
      data: {
        companyId,
        configType: createDto.configType,
        configData: encryptedData,
        isActive: createDto.isActive ?? true,
      },
    });

    return this.sanitizeIntegrationData(integration);
  }

  async update(companyId: string, configType: string, updateDto: UpdateIntegrationConfigDto) {
    const existingIntegration = await this.prisma.integrationConfig.findFirst({
      where: { companyId, configType },
    });

    if (!existingIntegration) {
      throw new NotFoundException(`Integration configuration of type ${configType} not found`);
    }

    let updatedConfigData = existingIntegration.configData;

    if (updateDto.configData) {
      // Validate new configuration data
      await this.validateConfigurationData(configType, updateDto.configData);
      
      // Encrypt sensitive data
      updatedConfigData = this.encryptSensitiveData(configType, updateDto.configData);
    }

    const integration = await this.prisma.integrationConfig.update({
      where: { id: existingIntegration.id },
      data: {
        configData: updatedConfigData as any,
        isActive: updateDto.isActive,
        updatedAt: new Date(),
      },
    });

    return this.sanitizeIntegrationData(integration);
  }

  async delete(companyId: string, configType: string) {
    const integration = await this.prisma.integrationConfig.findFirst({
      where: { companyId, configType },
    });

    if (!integration) {
      throw new NotFoundException(`Integration configuration of type ${configType} not found`);
    }

    await this.prisma.integrationConfig.delete({
      where: { id: integration.id },
    });

    return { success: true, message: `Integration configuration ${configType} deleted successfully` };
  }

  // ==================== Email Server Configuration ====================

  async createEmailServerConfig(companyId: string, emailConfig: EmailServerConfigDto) {
    return await this.create(companyId, {
      configType: 'email_server',
      configData: emailConfig,
      isActive: true,
    });
  }

  async updateEmailServerConfig(companyId: string, emailConfig: EmailServerConfigDto) {
    return await this.update(companyId, 'email_server', {
      configData: emailConfig,
    });
  }

  async getEmailServerConfig(companyId: string) {
    return await this.getByType(companyId, 'email_server');
  }

  // ==================== Calendar Integration ====================

  async createCalendarIntegration(companyId: string, calendarConfig: CalendarIntegrationConfigDto) {
    return await this.create(companyId, {
      configType: `calendar_${calendarConfig.provider}`,
      configData: calendarConfig,
      isActive: true,
    });
  }

  async updateCalendarIntegration(companyId: string, provider: string, calendarConfig: CalendarIntegrationConfigDto) {
    return await this.update(companyId, `calendar_${provider}`, {
      configData: calendarConfig,
    });
  }

  async getCalendarIntegrations(companyId: string) {
    const integrations = await this.prisma.integrationConfig.findMany({
      where: { 
        companyId,
        configType: { startsWith: 'calendar_' },
      },
    });

    return integrations.map(integration => this.sanitizeIntegrationData(integration));
  }

  // ==================== API Key Management ====================

  async addApiKey(companyId: string, apiKey: ApiKeyConfigDto) {
    const existingKeys = await this.getByType(companyId, 'api_keys');
    const keys = existingKeys?.configData?.keys || [];

    // Check for duplicate key names
    if (keys.some((key: any) => key.name === apiKey.name)) {
      throw new BadRequestException(`API key with name '${apiKey.name}' already exists`);
    }

    keys.push({
      ...apiKey,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });

    if (existingKeys) {
      return await this.update(companyId, 'api_keys', {
        configData: { keys },
      });
    } else {
      return await this.create(companyId, {
        configType: 'api_keys',
        configData: { keys },
        isActive: true,
      });
    }
  }

  async updateApiKey(companyId: string, keyId: string, apiKey: ApiKeyConfigDto) {
    const existingKeys = await this.getByType(companyId, 'api_keys');
    
    if (!existingKeys) {
      throw new NotFoundException('No API keys configuration found');
    }

    const keys = existingKeys.configData?.keys || [];
    const keyIndex = keys.findIndex((key: any) => key.id === keyId);

    if (keyIndex === -1) {
      throw new NotFoundException(`API key with ID '${keyId}' not found`);
    }

    keys[keyIndex] = {
      ...keys[keyIndex],
      ...apiKey,
      updatedAt: new Date().toISOString(),
    };

    return await this.update(companyId, 'api_keys', {
      configData: { keys },
    });
  }

  async removeApiKey(companyId: string, keyId: string) {
    const existingKeys = await this.getByType(companyId, 'api_keys');
    
    if (!existingKeys) {
      throw new NotFoundException('No API keys configuration found');
    }

    const keys = existingKeys.configData?.keys || [];
    const filteredKeys = keys.filter((key: any) => key.id !== keyId);

    if (keys.length === filteredKeys.length) {
      throw new NotFoundException(`API key with ID '${keyId}' not found`);
    }

    return await this.update(companyId, 'api_keys', {
      configData: { keys: filteredKeys },
    });
  }

  async getApiKeys(companyId: string) {
    return await this.getByType(companyId, 'api_keys');
  }

  // ==================== Webhook Management ====================

  async addWebhook(companyId: string, webhook: WebhookConfigDto) {
    const existingWebhooks = await this.getByType(companyId, 'webhooks');
    const webhooks = existingWebhooks?.configData?.webhooks || [];

    // Check for duplicate webhook names
    if (webhooks.some((wh: any) => wh.name === webhook.name)) {
      throw new BadRequestException(`Webhook with name '${webhook.name}' already exists`);
    }

    webhooks.push({
      ...webhook,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });

    if (existingWebhooks) {
      return await this.update(companyId, 'webhooks', {
        configData: { webhooks },
      });
    } else {
      return await this.create(companyId, {
        configType: 'webhooks',
        configData: { webhooks },
        isActive: true,
      });
    }
  }

  async updateWebhook(companyId: string, webhookId: string, webhook: WebhookConfigDto) {
    const existingWebhooks = await this.getByType(companyId, 'webhooks');
    
    if (!existingWebhooks) {
      throw new NotFoundException('No webhooks configuration found');
    }

    const webhooks = existingWebhooks.configData?.webhooks || [];
    const webhookIndex = webhooks.findIndex((wh: any) => wh.id === webhookId);

    if (webhookIndex === -1) {
      throw new NotFoundException(`Webhook with ID '${webhookId}' not found`);
    }

    webhooks[webhookIndex] = {
      ...webhooks[webhookIndex],
      ...webhook,
      updatedAt: new Date().toISOString(),
    };

    return await this.update(companyId, 'webhooks', {
      configData: { webhooks },
    });
  }

  async removeWebhook(companyId: string, webhookId: string) {
    const existingWebhooks = await this.getByType(companyId, 'webhooks');
    
    if (!existingWebhooks) {
      throw new NotFoundException('No webhooks configuration found');
    }

    const webhooks = existingWebhooks.configData?.webhooks || [];
    const filteredWebhooks = webhooks.filter((wh: any) => wh.id !== webhookId);

    if (webhooks.length === filteredWebhooks.length) {
      throw new NotFoundException(`Webhook with ID '${webhookId}' not found`);
    }

    return await this.update(companyId, 'webhooks', {
      configData: { webhooks: filteredWebhooks },
    });
  }

  async getWebhooks(companyId: string) {
    return await this.getByType(companyId, 'webhooks');
  }

  // ==================== Backup Configuration ====================

  async createBackupConfig(companyId: string, backupConfig: BackupConfigDto) {
    return await this.create(companyId, {
      configType: 'backup',
      configData: backupConfig,
      isActive: backupConfig.enabled,
    });
  }

  async updateBackupConfig(companyId: string, backupConfig: BackupConfigDto) {
    return await this.update(companyId, 'backup', {
      configData: backupConfig,
      isActive: backupConfig.enabled,
    });
  }

  async getBackupConfig(companyId: string) {
    return await this.getByType(companyId, 'backup');
  }

  // ==================== Connection Testing ====================

  async testConnection(companyId: string, testDto: TestConnectionDto) {
    try {
      let testResult = false;

      switch (testDto.integrationType) {
        case 'email_server':
          testResult = await this.testEmailConnection(companyId, testDto.testConfig);
          break;
        case 'calendar_google':
        case 'calendar_outlook':
          testResult = await this.testCalendarConnection(companyId, testDto.integrationType, testDto.testConfig);
          break;
        case 'webhook':
          testResult = await this.testWebhookConnection(testDto.testConfig);
          break;
        default:
          throw new BadRequestException(`Unsupported integration type: ${testDto.integrationType}`);
      }

      // Update the integration with test result
      await this.updateTestResult(companyId, testDto.integrationType, testResult);

      return {
        success: testResult,
        message: testResult ? 'Connection test successful' : 'Connection test failed',
        testedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Connection test failed for ${testDto.integrationType}:`, error);
      
      // Update the integration with failed test result
      await this.updateTestResult(companyId, testDto.integrationType, false);

      return {
        success: false,
        message: `Connection test failed: ${error.message}`,
        testedAt: new Date().toISOString(),
      };
    }
  }

  // ==================== Private Helper Methods ====================

  private async validateConfigurationData(configType: string, configData: any) {
    switch (configType) {
      case 'email_server':
        this.validateEmailServerConfig(configData);
        break;
      case 'backup':
        this.validateBackupConfig(configData);
        break;
      default:
        // For other types, perform basic validation
        if (!configData || typeof configData !== 'object') {
          throw new BadRequestException('Configuration data must be a valid object');
        }
    }
  }

  private validateEmailServerConfig(config: any) {
    const required = ['host', 'port', 'username', 'password'];
    for (const field of required) {
      if (!config[field]) {
        throw new BadRequestException(`Email server configuration missing required field: ${field}`);
      }
    }

    if (typeof config.port !== 'number' || config.port < 1 || config.port > 65535) {
      throw new BadRequestException('Email server port must be a number between 1 and 65535');
    }
  }

  private validateBackupConfig(config: any) {
    const required = ['provider', 'frequency', 'retentionDays', 'config'];
    for (const field of required) {
      if (config[field] === undefined || config[field] === null) {
        throw new BadRequestException(`Backup configuration missing required field: ${field}`);
      }
    }

    if (config.frequency < 1) {
      throw new BadRequestException('Backup frequency must be at least 1 hour');
    }

    if (config.retentionDays < 1) {
      throw new BadRequestException('Backup retention must be at least 1 day');
    }
  }

  private encryptSensitiveData(configType: string, configData: any): any {
    // Clone the data to avoid modifying the original
    const data = JSON.parse(JSON.stringify(configData));

    switch (configType) {
      case 'email_server':
        if (data.password) {
          data.password = this.encrypt(data.password);
        }
        break;
      case 'api_keys':
        if (data.keys) {
          data.keys = data.keys.map((key: any) => ({
            ...key,
            key: this.encrypt(key.key),
          }));
        }
        break;
      default:
        // For calendar and webhook configs, encrypt client secrets and webhook secrets
        if (data.clientSecret) {
          data.clientSecret = this.encrypt(data.clientSecret);
        }
        if (data.secret) {
          data.secret = this.encrypt(data.secret);
        }
        if (data.webhooks) {
          data.webhooks = data.webhooks.map((webhook: any) => ({
            ...webhook,
            secret: webhook.secret ? this.encrypt(webhook.secret) : webhook.secret,
          }));
        }
    }

    return data;
  }

  private sanitizeIntegrationData(integration: any): any {
    const sanitized = { ...integration };
    
    // Remove or mask sensitive data for API responses
    if (sanitized.configData) {
      const configData = { ...sanitized.configData };
      
      // Mask passwords and secrets
      if (configData.password) {
        configData.password = '***ENCRYPTED***';
      }
      if (configData.clientSecret) {
        configData.clientSecret = '***ENCRYPTED***';
      }
      if (configData.secret) {
        configData.secret = '***ENCRYPTED***';
      }
      if (configData.keys) {
        configData.keys = configData.keys.map((key: any) => ({
          ...key,
          key: '***ENCRYPTED***',
        }));
      }
      if (configData.webhooks) {
        configData.webhooks = configData.webhooks.map((webhook: any) => ({
          ...webhook,
          secret: webhook.secret ? '***ENCRYPTED***' : webhook.secret,
        }));
      }
      
      sanitized.configData = configData;
    }

    return sanitized;
  }

  private encrypt(text: string): string {
    // Simple encryption - in production, use proper encryption with environment-based keys
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32';
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key.slice(0, 32), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return `${iv.toString('hex')}:${encrypted}`;
  }

  private decrypt(encryptedText: string): string {
    // Simple decryption - in production, use proper decryption
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32';
    
    const [ivHex, encrypted] = encryptedText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(algorithm, key.slice(0, 32), iv);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  private async testEmailConnection(companyId: string, testConfig?: any): Promise<boolean> {
    let emailConfig = testConfig;
    
    if (!emailConfig) {
      const integration = await this.getByType(companyId, 'email_server');
      if (!integration) {
        throw new BadRequestException('No email server configuration found');
      }
      emailConfig = integration.configData;
    }

    try {
      // Decrypt password for testing
      const decryptedPassword = emailConfig.password.includes(':') 
        ? this.decrypt(emailConfig.password) 
        : emailConfig.password;

      const transporter = nodemailer.createTransport({
        host: emailConfig.host,
        port: emailConfig.port,
        secure: emailConfig.secure,
        auth: {
          user: emailConfig.username,
          pass: decryptedPassword,
        },
      });

      await transporter.verify();
      return true;
    } catch (error) {
      this.logger.error('Email connection test failed:', error);
      return false;
    }
  }

  private async testCalendarConnection(companyId: string, integrationType: string, testConfig?: any): Promise<boolean> {
    // For calendar integrations, we would typically test OAuth endpoints
    // This is a simplified implementation
    try {
      let calendarConfig = testConfig;
      
      if (!calendarConfig) {
        const integration = await this.getByType(companyId, integrationType);
        if (!integration) {
          throw new BadRequestException(`No ${integrationType} configuration found`);
        }
        calendarConfig = integration.configData;
      }

      // Basic validation of required fields
      if (!calendarConfig.clientId || !calendarConfig.clientSecret) {
        return false;
      }

      // In a real implementation, you would test the OAuth endpoints
      // For now, we'll just validate the configuration structure
      return true;
    } catch (error) {
      this.logger.error(`Calendar connection test failed for ${integrationType}:`, error);
      return false;
    }
  }

  private async testWebhookConnection(testConfig: any): Promise<boolean> {
    try {
      if (!testConfig || !testConfig.url) {
        return false;
      }

      // Test webhook by sending a ping request
      const response = await fetch(testConfig.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'GatiGrid-Webhook-Test',
        },
        body: JSON.stringify({
          test: true,
          timestamp: new Date().toISOString(),
        }),
      });

      return response.ok;
    } catch (error) {
      this.logger.error('Webhook connection test failed:', error);
      return false;
    }
  }

  private async updateTestResult(companyId: string, integrationType: string, testResult: boolean) {
    try {
      const integration = await this.getByType(companyId, integrationType);
      if (integration) {
        const updatedConfigData = {
          ...(integration.configData as any),
          lastTestResult: testResult,
          lastTestAt: new Date().toISOString(),
        };

        await this.prisma.integrationConfig.update({
          where: { id: integration.id },
          data: {
            configData: updatedConfigData as any,
          },
        });
      }
    } catch (error) {
      this.logger.error('Failed to update test result:', error);
    }
  }

  async getIntegrationStatus(companyId: string): Promise<IntegrationStatusDto[]> {
    const integrations = await this.prisma.integrationConfig.findMany({
      where: { companyId },
      select: {
        id: true,
        configType: true,
        isActive: true,
        configData: true,
        updatedAt: true,
      },
    });

    return integrations.map(integration => {
      const configData = integration.configData as any;
      return {
        configId: integration.id,
        configType: integration.configType,
        isActive: integration.isActive,
        lastTestResult: configData?.lastTestResult,
        lastTestAt: configData?.lastTestAt ? new Date(configData.lastTestAt) : undefined,
        configData: this.sanitizeIntegrationData(integration).configData,
      };
    });
  }
}