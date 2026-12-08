import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateSecurityConfigDto, UpdateSecurityConfigDto } from './dto/security-config.dto';
import { SecurityPolicy } from '@prisma/client';

@Injectable()
export class SecurityService {
  constructor(private prisma: PrismaService) {}

  async create(companyId: string, createDto: CreateSecurityConfigDto): Promise<SecurityPolicy> {
    // Validate password policy
    this.validatePasswordPolicy(createDto.passwordPolicy);
    
    // Validate session configuration
    this.validateSessionConfig(createDto.sessionConfig);
    
    // Validate access control rules
    if (createDto.accessControls) {
      this.validateAccessControls(createDto.accessControls);
    }
    
    // Validate IP restrictions
    if (createDto.ipRestrictions) {
      this.validateIPRestrictions(createDto.ipRestrictions);
    }

    try {
      return await this.prisma.securityPolicy.create({
        data: {
          companyId,
          passwordPolicy: createDto.passwordPolicy as any,
          sessionConfig: createDto.sessionConfig as any,
          twoFactorConfig: createDto.twoFactorConfig as any,
          accessControls: createDto.accessControls as any || [],
          ipRestrictions: createDto.ipRestrictions as any || [],
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Security policy already exists for this company');
      }
      throw error;
    }
  }

  async findByCompanyId(companyId: string): Promise<SecurityPolicy | null> {
    return await this.prisma.securityPolicy.findUnique({
      where: { companyId },
    });
  }

  async update(companyId: string, updateDto: UpdateSecurityConfigDto): Promise<SecurityPolicy> {
    const existingPolicy = await this.findByCompanyId(companyId);
    if (!existingPolicy) {
      throw new NotFoundException('Security policy not found');
    }

    // Validate updates
    if (updateDto.passwordPolicy) {
      this.validatePasswordPolicy(updateDto.passwordPolicy);
    }
    
    if (updateDto.sessionConfig) {
      this.validateSessionConfig(updateDto.sessionConfig);
    }
    
    if (updateDto.accessControls) {
      this.validateAccessControls(updateDto.accessControls);
    }
    
    if (updateDto.ipRestrictions) {
      this.validateIPRestrictions(updateDto.ipRestrictions);
    }

    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        passwordPolicy: updateDto.passwordPolicy as any,
        sessionConfig: updateDto.sessionConfig as any,
        twoFactorConfig: updateDto.twoFactorConfig as any,
        accessControls: updateDto.accessControls as any,
        ipRestrictions: updateDto.ipRestrictions as any,
      },
    });
  }

  async delete(companyId: string): Promise<void> {
    const existingPolicy = await this.findByCompanyId(companyId);
    if (!existingPolicy) {
      throw new NotFoundException('Security policy not found');
    }

    await this.prisma.securityPolicy.delete({
      where: { companyId },
    });
  }

  async getOrCreateDefault(companyId: string): Promise<SecurityPolicy> {
    let policy = await this.findByCompanyId(companyId);
    
    if (!policy) {
      // Create default security policy
      policy = await this.create(companyId, {
        passwordPolicy: {
          minLength: 8,
          maxLength: 128,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: false,
          preventReuse: 5,
          expirationDays: 90,
        },
        sessionConfig: {
          timeoutMinutes: 480, // 8 hours
          maxConcurrentSessions: 3,
          requireReauth: true,
          warningMinutes: 5,
          autoLogoutInactive: true,
        },
        twoFactorConfig: {
          enabled: false,
          required: false,
          allowedMethods: ['totp', 'sms'],
          gracePeriodDays: 7,
        },
        accessControls: [],
        ipRestrictions: [],
      });
    }

    return policy;
  }

  async updatePasswordPolicy(companyId: string, passwordPolicy: any): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    this.validatePasswordPolicy(passwordPolicy);
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        passwordPolicy: {
          ...(policy.passwordPolicy as any || {}),
          ...passwordPolicy,
        },
      },
    });
  }

  async updateSessionConfig(companyId: string, sessionConfig: any): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    this.validateSessionConfig(sessionConfig);
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        sessionConfig: {
          ...(policy.sessionConfig as any || {}),
          ...sessionConfig,
        },
      },
    });
  }

  async updateTwoFactorConfig(companyId: string, twoFactorConfig: any): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        twoFactorConfig: {
          ...(policy.twoFactorConfig as any || {}),
          ...twoFactorConfig,
        },
      },
    });
  }

  async addAccessControlRule(companyId: string, rule: any): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    this.validateAccessControls([rule]);
    
    const currentRules = (policy.accessControls as any[]) || [];
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        accessControls: [...currentRules, rule],
      },
    });
  }

  async removeAccessControlRule(companyId: string, ruleIndex: number): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    const currentRules = (policy.accessControls as any[]) || [];
    
    if (ruleIndex < 0 || ruleIndex >= currentRules.length) {
      throw new BadRequestException('Invalid rule index');
    }
    
    currentRules.splice(ruleIndex, 1);
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        accessControls: currentRules,
      },
    });
  }

  async addIPRestriction(companyId: string, restriction: any): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    this.validateIPRestrictions([restriction]);
    
    const currentRestrictions = (policy.ipRestrictions as any[]) || [];
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        ipRestrictions: [...currentRestrictions, restriction],
      },
    });
  }

  async removeIPRestriction(companyId: string, restrictionIndex: number): Promise<SecurityPolicy> {
    const policy = await this.getOrCreateDefault(companyId);
    
    const currentRestrictions = (policy.ipRestrictions as any[]) || [];
    
    if (restrictionIndex < 0 || restrictionIndex >= currentRestrictions.length) {
      throw new BadRequestException('Invalid restriction index');
    }
    
    currentRestrictions.splice(restrictionIndex, 1);
    
    return await this.prisma.securityPolicy.update({
      where: { companyId },
      data: {
        ipRestrictions: currentRestrictions,
      },
    });
  }

  async validatePassword(password: string, policy: any): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    if (password.length < policy.minLength) {
      errors.push(`Password must be at least ${policy.minLength} characters long`);
    }
    
    if (password.length > policy.maxLength) {
      errors.push(`Password must be no more than ${policy.maxLength} characters long`);
    }
    
    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (policy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (policy.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    
    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private validatePasswordPolicy(policy: any): void {
    if (policy.minLength >= policy.maxLength) {
      throw new BadRequestException('Minimum password length must be less than maximum length');
    }
    
    if (policy.minLength < 6) {
      throw new BadRequestException('Minimum password length cannot be less than 6 characters');
    }
    
    if (policy.maxLength > 256) {
      throw new BadRequestException('Maximum password length cannot exceed 256 characters');
    }
    
    if (policy.preventReuse !== undefined && (policy.preventReuse < 0 || policy.preventReuse > 24)) {
      throw new BadRequestException('Password reuse prevention must be between 0 and 24');
    }
    
    if (policy.expirationDays !== undefined && (policy.expirationDays < 0 || policy.expirationDays > 365)) {
      throw new BadRequestException('Password expiration must be between 0 and 365 days');
    }
  }

  private validateSessionConfig(config: any): void {
    if (config.timeoutMinutes < 5 || config.timeoutMinutes > 1440) {
      throw new BadRequestException('Session timeout must be between 5 and 1440 minutes');
    }
    
    if (config.maxConcurrentSessions < 1 || config.maxConcurrentSessions > 10) {
      throw new BadRequestException('Maximum concurrent sessions must be between 1 and 10');
    }
    
    if (config.warningMinutes !== undefined && (config.warningMinutes < 1 || config.warningMinutes > 60)) {
      throw new BadRequestException('Session warning time must be between 1 and 60 minutes');
    }
  }

  private validateAccessControls(rules: any[]): void {
    for (const rule of rules) {
      if (!rule.resource || typeof rule.resource !== 'string') {
        throw new BadRequestException('Access control rule must have a valid resource pattern');
      }
      
      if (!Array.isArray(rule.roles) || rule.roles.length === 0) {
        throw new BadRequestException('Access control rule must specify at least one role');
      }
      
      if (!Array.isArray(rule.methods) || rule.methods.length === 0) {
        throw new BadRequestException('Access control rule must specify at least one HTTP method');
      }
      
      const validMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];
      for (const method of rule.methods) {
        if (!validMethods.includes(method.toUpperCase())) {
          throw new BadRequestException(`Invalid HTTP method: ${method}`);
        }
      }
    }
  }

  private validateIPRestrictions(restrictions: any[]): void {
    for (const restriction of restrictions) {
      if (!restriction.ipRange || typeof restriction.ipRange !== 'string') {
        throw new BadRequestException('IP restriction must have a valid IP range');
      }
      
      if (!['allow', 'deny'].includes(restriction.type)) {
        throw new BadRequestException('IP restriction type must be either "allow" or "deny"');
      }
      
      // Basic IP/CIDR validation
      const ipPattern = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
      if (!ipPattern.test(restriction.ipRange)) {
        throw new BadRequestException(`Invalid IP range format: ${restriction.ipRange}`);
      }
    }
  }
}