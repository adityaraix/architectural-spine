import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { CompanySettingsService } from './company-settings.service';
import { UserPreferencesService } from './user-preferences.service';
import { MemberProfileService } from './member-profile.service';
import { SecurityService } from './security.service';
import { NotificationService } from './notification.service';
import { IntegrationService } from './integration.service';
import { ConfigurationAuditService } from './configuration-audit.service';
import { CompanyPolicyService } from './company-policy.service';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Module({
  controllers: [SettingsController],
  providers: [
    CompanySettingsService,
    UserPreferencesService,
    MemberProfileService,
    SecurityService,
    NotificationService,
    IntegrationService,
    ConfigurationAuditService,
    CompanyPolicyService,
    PrismaService,
  ],
  exports: [
    CompanySettingsService,
    UserPreferencesService,
    MemberProfileService,
    SecurityService,
    NotificationService,
    IntegrationService,
    ConfigurationAuditService,
    CompanyPolicyService,
  ],
})
export class SettingsModule {}