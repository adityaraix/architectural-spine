import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

export interface AuditLogEntry {
  companyId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: any;
  newValues?: any;
}

export interface AuditLogFilter {
  companyId: string;
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

@Injectable()
export class ConfigurationAuditService {
  private readonly logger = new Logger(ConfigurationAuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an audit log entry for configuration changes
   */
  async logConfigurationChange(entry: AuditLogEntry): Promise<void> {
    try {
      await this.prisma.configurationAuditLog.create({
        data: {
          companyId: entry.companyId,
          userId: entry.userId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId,
          oldValues: entry.oldValues ? this.sanitizeValues(entry.oldValues) : null,
          newValues: entry.newValues ? this.sanitizeValues(entry.newValues) : null,
          timestamp: new Date(),
        },
      });

      this.logger.log(`Audit log created: ${entry.action} on ${entry.entityType} by user ${entry.userId}`);
    } catch (error) {
      this.logger.error('Failed to create audit log entry:', error);
      // Don't throw error to avoid breaking the main operation
    }
  }

  /**
   * Log company settings changes
   */
  async logCompanySettingsChange(
    companyId: string,
    userId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE',
    settingsType: string,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `COMPANY_SETTINGS_${action}`,
      entityType: 'CompanySettings',
      entityId: `${companyId}:${settingsType}`,
      oldValues: this.sanitizeValues(oldValues),
      newValues: this.sanitizeValues(newValues),
    });
  }

  /**
   * Log user preferences changes
   */
  async logUserPreferencesChange(
    companyId: string,
    userId: string,
    targetUserId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'RESET',
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `USER_PREFERENCES_${action}`,
      entityType: 'UserPreferences',
      entityId: targetUserId,
      oldValues: this.sanitizeValues(oldValues),
      newValues: this.sanitizeValues(newValues),
    });
  }

  /**
   * Log security policy changes
   */
  async logSecurityPolicyChange(
    companyId: string,
    userId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE',
    policyType: string,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `SECURITY_POLICY_${action}`,
      entityType: 'SecurityPolicy',
      entityId: `${companyId}:${policyType}`,
      oldValues: this.sanitizeSecurityValues(oldValues),
      newValues: this.sanitizeSecurityValues(newValues),
    });
  }

  /**
   * Log notification configuration changes
   */
  async logNotificationConfigChange(
    companyId: string,
    userId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE',
    configType: string,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `NOTIFICATION_CONFIG_${action}`,
      entityType: 'NotificationConfig',
      entityId: `${companyId}:${configType}`,
      oldValues: this.sanitizeValues(oldValues),
      newValues: this.sanitizeValues(newValues),
    });
  }

  /**
   * Log integration configuration changes
   */
  async logIntegrationConfigChange(
    companyId: string,
    userId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'TEST',
    integrationType: string,
    integrationId?: string,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `INTEGRATION_CONFIG_${action}`,
      entityType: 'IntegrationConfig',
      entityId: integrationId || `${companyId}:${integrationType}`,
      oldValues: this.sanitizeIntegrationValues(oldValues),
      newValues: this.sanitizeIntegrationValues(newValues),
    });
  }

  /**
   * Log policy template changes
   */
  async logPolicyTemplateChange(
    companyId: string,
    userId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'APPLY',
    templateId: string,
    templateName?: string,
    oldValues?: any,
    newValues?: any,
  ): Promise<void> {
    await this.logConfigurationChange({
      companyId,
      userId,
      action: `POLICY_TEMPLATE_${action}`,
      entityType: 'PolicyTemplate',
      entityId: templateId,
      oldValues: this.sanitizeValues(oldValues),
      newValues: this.sanitizeValues(newValues),
    });
  }

  /**
   * Query audit logs with filtering and pagination
   */
  async queryAuditLogs(filter: AuditLogFilter) {
    const where: any = {
      companyId: filter.companyId,
    };

    if (filter.userId) {
      where.userId = filter.userId;
    }

    if (filter.action) {
      where.action = { contains: filter.action, mode: 'insensitive' };
    }

    if (filter.entityType) {
      where.entityType = filter.entityType;
    }

    if (filter.entityId) {
      where.entityId = filter.entityId;
    }

    if (filter.startDate || filter.endDate) {
      where.timestamp = {};
      if (filter.startDate) {
        where.timestamp.gte = filter.startDate;
      }
      if (filter.endDate) {
        where.timestamp.lte = filter.endDate;
      }
    }

    const [logs, total] = await Promise.all([
      this.prisma.configurationAuditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { timestamp: 'desc' },
        take: filter.limit || 50,
        skip: filter.offset || 0,
      }),
      this.prisma.configurationAuditLog.count({ where }),
    ]);

    return {
      logs: logs.map(log => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        oldValues: log.oldValues,
        newValues: log.newValues,
        timestamp: log.timestamp,
        user: {
          id: log.user.id,
          email: log.user.email,
          name: `${log.user.firstName} ${log.user.lastName}`.trim(),
        },
      })),
      total,
      hasMore: (filter.offset || 0) + logs.length < total,
    };
  }

  /**
   * Get audit logs for a specific entity
   */
  async getEntityAuditHistory(
    companyId: string,
    entityType: string,
    entityId: string,
    limit: number = 20,
  ) {
    return this.queryAuditLogs({
      companyId,
      entityType,
      entityId,
      limit,
    });
  }

  /**
   * Get recent audit logs for a company
   */
  async getRecentAuditLogs(companyId: string, limit: number = 10) {
    return this.queryAuditLogs({
      companyId,
      limit,
    });
  }

  /**
   * Get audit logs by user
   */
  async getUserAuditLogs(
    companyId: string,
    userId: string,
    startDate?: Date,
    endDate?: Date,
    limit: number = 50,
  ) {
    return this.queryAuditLogs({
      companyId,
      userId,
      startDate,
      endDate,
      limit,
    });
  }

  /**
   * Get audit statistics for a company
   */
  async getAuditStatistics(companyId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [totalLogs, actionStats, entityStats, userStats] = await Promise.all([
      // Total logs count
      this.prisma.configurationAuditLog.count({
        where: {
          companyId,
          timestamp: { gte: startDate },
        },
      }),

      // Action statistics
      this.prisma.configurationAuditLog.groupBy({
        by: ['action'],
        where: {
          companyId,
          timestamp: { gte: startDate },
        },
        _count: { action: true },
        orderBy: { _count: { action: 'desc' } },
      }),

      // Entity type statistics
      this.prisma.configurationAuditLog.groupBy({
        by: ['entityType'],
        where: {
          companyId,
          timestamp: { gte: startDate },
        },
        _count: { entityType: true },
        orderBy: { _count: { entityType: 'desc' } },
      }),

      // User activity statistics
      this.prisma.configurationAuditLog.groupBy({
        by: ['userId'],
        where: {
          companyId,
          timestamp: { gte: startDate },
        },
        _count: { userId: true },
        orderBy: { _count: { userId: 'desc' } },
        take: 10,
      }),
    ]);

    return {
      totalLogs,
      period: `${days} days`,
      actionBreakdown: actionStats.map(stat => ({
        action: stat.action,
        count: stat._count.action,
      })),
      entityBreakdown: entityStats.map(stat => ({
        entityType: stat.entityType,
        count: stat._count.entityType,
      })),
      topUsers: userStats.map(stat => ({
        userId: stat.userId,
        count: stat._count.userId,
      })),
    };
  }

  /**
   * Archive old audit logs (for retention policy)
   */
  async archiveOldLogs(companyId: string, retentionDays: number = 365) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const deletedCount = await this.prisma.configurationAuditLog.deleteMany({
      where: {
        companyId,
        timestamp: { lt: cutoffDate },
      },
    });

    this.logger.log(`Archived ${deletedCount.count} audit logs older than ${retentionDays} days for company ${companyId}`);

    return {
      archivedCount: deletedCount.count,
      cutoffDate,
    };
  }

  /**
   * Export audit logs to JSON format
   */
  async exportAuditLogs(filter: AuditLogFilter) {
    const result = await this.queryAuditLogs({
      ...filter,
      limit: 10000, // Large limit for export
    });

    return {
      exportDate: new Date().toISOString(),
      filter,
      totalRecords: result.total,
      logs: result.logs,
    };
  }

  /**
   * Sanitize values to remove sensitive information
   */
  private sanitizeValues(values: any): any {
    if (!values || typeof values !== 'object') {
      return values;
    }

    // Remove or mask sensitive fields
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'apiKey', 'clientSecret'];
    
    const sanitizeObject = (obj: any): any => {
      if (obj === null || obj === undefined) {
        return obj;
      }
      
      if (Array.isArray(obj)) {
        return obj.map(sanitizeObject);
      }
      
      if (typeof obj === 'object') {
        const result: any = {};
        for (const [key, value] of Object.entries(obj)) {
          if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
            result[key] = '***REDACTED***';
          } else if (value && typeof value === 'object') {
            result[key] = sanitizeObject(value);
          } else {
            result[key] = value;
          }
        }
        return result;
      }
      
      return obj;
    };

    return sanitizeObject(values);
  }

  /**
   * Sanitize security-specific values
   */
  private sanitizeSecurityValues(values: any): any {
    if (!values) return values;

    const sanitized = this.sanitizeValues(values);
    
    // Additional security-specific sanitization
    if (sanitized.passwordPolicy) {
      // Keep policy rules but remove any example passwords
      if (sanitized.passwordPolicy.examples) {
        sanitized.passwordPolicy.examples = '***REDACTED***';
      }
    }

    if (sanitized.accessControlRules && Array.isArray(sanitized.accessControlRules)) {
      // Sanitize IP addresses in access control rules
      sanitized.accessControlRules = sanitized.accessControlRules.map((rule: any) => ({
        ...rule,
        ipAddress: rule.ipAddress ? '***REDACTED***' : undefined,
      }));
    }

    return sanitized;
  }

  /**
   * Sanitize integration-specific values
   */
  private sanitizeIntegrationValues(values: any): any {
    if (!values) return values;

    const sanitized = this.sanitizeValues(values);
    
    // Additional integration-specific sanitization
    if (sanitized.keys && Array.isArray(sanitized.keys)) {
      sanitized.keys = sanitized.keys.map((key: any) => ({
        ...key,
        key: '***REDACTED***',
      }));
    }

    if (sanitized.webhooks && Array.isArray(sanitized.webhooks)) {
      sanitized.webhooks = sanitized.webhooks.map((webhook: any) => ({
        ...webhook,
        secret: webhook.secret ? '***REDACTED***' : undefined,
      }));
    }

    return sanitized;
  }
}