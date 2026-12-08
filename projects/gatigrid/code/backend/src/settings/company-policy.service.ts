import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateCompanyPolicyDto, UpdateCompanyPolicyDto } from './dto/company-policy.dto';
import { CompanyPolicy } from '@prisma/client';

@Injectable()
export class CompanyPolicyService {
  constructor(private prisma: PrismaService) {}

  // Default system policies that should be available for all companies
  private readonly DEFAULT_POLICIES = [
    {
      policyKey: 'auto_approval_sick_leave',
      policyName: 'Auto-Approval for Sick Leave',
      description: 'Automatically approve sick leave requests under 2 days',
      enabled: true,
      config: { maxDays: 2, requireDocuments: false }
    },
    {
      policyKey: 'weekend_work_policy',
      policyName: 'Weekend Work Policy',
      description: 'Allow employees to mark weekend attendance for comp-off',
      enabled: true,
      config: { compOffRatio: 1.0, requireApproval: false }
    },
    {
      policyKey: 'leave_balance_lock',
      policyName: 'Leave Balance Lock',
      description: 'Prevent negative leave balances',
      enabled: true,
      config: { allowOverdraft: false, overdraftLimit: 0 }
    },
    {
      policyKey: 'holiday_carry_forward',
      policyName: 'Holiday Carry Forward',
      description: 'Allow unused leaves to carry forward to next year',
      enabled: false,
      config: { maxCarryForward: 10, expiryMonths: 3 }
    }
  ];

  async getAllPolicies(companyId: string): Promise<CompanyPolicy[]> {
    // Check if company exists
    const company = await this.prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // Get existing policies
    const existingPolicies = await this.prisma.companyPolicy.findMany({
      where: { companyId },
      include: {
        modifier: {
          select: { firstName: true, lastName: true, email: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    // If no policies exist, create default ones
    if (existingPolicies.length === 0) {
      return this.initializeDefaultPolicies(companyId);
    }

    return existingPolicies;
  }

  async getPolicy(companyId: string, policyKey: string): Promise<CompanyPolicy> {
    const policy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      },
      include: {
        modifier: {
          select: { firstName: true, lastName: true, email: true }
        }
      }
    });

    if (!policy) {
      throw new NotFoundException(`Policy '${policyKey}' not found for company`);
    }

    return policy;
  }

  async createPolicy(
    companyId: string, 
    createDto: CreateCompanyPolicyDto, 
    modifiedBy: string
  ): Promise<CompanyPolicy> {
    // Check if policy already exists
    const existingPolicy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey: createDto.policyKey }
      }
    });

    if (existingPolicy) {
      throw new BadRequestException(`Policy '${createDto.policyKey}' already exists`);
    }

    return this.prisma.companyPolicy.create({
      data: {
        companyId,
        policyKey: createDto.policyKey,
        policyName: createDto.policyName,
        description: createDto.description,
        enabled: createDto.enabled,
        config: createDto.config || {},
        modifiedBy
      },
      include: {
        modifier: {
          select: { firstName: true, lastName: true, email: true }
        }
      }
    });
  }

  async updatePolicy(
    companyId: string,
    policyKey: string,
    updateDto: UpdateCompanyPolicyDto,
    modifiedBy: string
  ): Promise<CompanyPolicy> {
    // Check if policy exists
    const existingPolicy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });

    if (!existingPolicy) {
      throw new NotFoundException(`Policy '${policyKey}' not found`);
    }

    return this.prisma.companyPolicy.update({
      where: {
        companyId_policyKey: { companyId, policyKey }
      },
      data: {
        enabled: updateDto.enabled,
        config: updateDto.config !== undefined ? updateDto.config as any : existingPolicy.config,
        modifiedBy,
        updatedAt: new Date()
      },
      include: {
        modifier: {
          select: { firstName: true, lastName: true, email: true }
        }
      }
    });
  }

  async togglePolicy(
    companyId: string,
    policyKey: string,
    modifiedBy: string
  ): Promise<CompanyPolicy> {
    const existingPolicy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });

    if (!existingPolicy) {
      throw new NotFoundException(`Policy '${policyKey}' not found`);
    }

    return this.prisma.companyPolicy.update({
      where: {
        companyId_policyKey: { companyId, policyKey }
      },
      data: {
        enabled: !existingPolicy.enabled,
        modifiedBy,
        updatedAt: new Date()
      },
      include: {
        modifier: {
          select: { firstName: true, lastName: true, email: true }
        }
      }
    });
  }

  async bulkUpdatePolicies(
    companyId: string,
    policies: Array<{ policyKey: string; enabled: boolean; config?: Record<string, any> }>,
    modifiedBy: string
  ): Promise<CompanyPolicy[]> {
    const updatedPolicies: CompanyPolicy[] = [];

    for (const policyUpdate of policies) {
      try {
        const updated = await this.updatePolicy(
          companyId,
          policyUpdate.policyKey,
          {
            enabled: policyUpdate.enabled,
            config: policyUpdate.config
          },
          modifiedBy
        );
        updatedPolicies.push(updated);
      } catch (error) {
        // Log error but continue with other policies
        console.error(`Failed to update policy ${policyUpdate.policyKey}:`, error);
      }
    }

    return updatedPolicies;
  }

  async deletePolicy(companyId: string, policyKey: string): Promise<void> {
    const existingPolicy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });

    if (!existingPolicy) {
      throw new NotFoundException(`Policy '${policyKey}' not found`);
    }

    await this.prisma.companyPolicy.delete({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });
  }

  private async initializeDefaultPolicies(companyId: string): Promise<CompanyPolicy[]> {
    // Get a system user to use as the modifier (first admin user)
    const systemUser = await this.prisma.user.findFirst({
      where: {
        memberships: {
          some: {
            companyId,
            role: { in: ['ADMIN'] }
          }
        }
      }
    });

    if (!systemUser) {
      throw new BadRequestException('No admin user found to initialize policies');
    }

    const createdPolicies: CompanyPolicy[] = [];

    for (const defaultPolicy of this.DEFAULT_POLICIES) {
      const created = await this.prisma.companyPolicy.create({
        data: {
          companyId,
          policyKey: defaultPolicy.policyKey,
          policyName: defaultPolicy.policyName,
          description: defaultPolicy.description,
          enabled: defaultPolicy.enabled,
          config: defaultPolicy.config,
          modifiedBy: systemUser.id
        },
        include: {
          modifier: {
            select: { firstName: true, lastName: true, email: true }
          }
        }
      });
      createdPolicies.push(created);
    }

    return createdPolicies;
  }

  // Helper method to check if a specific policy is enabled
  async isPolicyEnabled(companyId: string, policyKey: string): Promise<boolean> {
    const policy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });

    return policy?.enabled || false;
  }

  // Helper method to get policy configuration
  async getPolicyConfig(companyId: string, policyKey: string): Promise<Record<string, any>> {
    const policy = await this.prisma.companyPolicy.findUnique({
      where: {
        companyId_policyKey: { companyId, policyKey }
      }
    });

    return policy?.config as Record<string, any> || {};
  }
}