import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.gaurd';
import { Roles } from '../common/decorators/roles.decorators';
import { CompanySettingsService } from './company-settings.service';
import { UserPreferencesService } from './user-preferences.service';
import { MemberProfileService } from './member-profile.service';
import { SecurityService } from './security.service';
import { NotificationService } from './notification.service';
import { IntegrationService } from './integration.service';
import { ConfigurationAuditService } from './configuration-audit.service';
import { CompanyPolicyService } from './company-policy.service';
import {
  CreateCompanySettingsDto,
  UpdateCompanySettingsDto,
  UpdateBrandingDto,
  UpdatePoliciesDto,
  UpdateLocalizationDto,
  UpdateNotificationsDto,
} from './dto/company-settings.dto';
import {
  CreateUserPreferencesDto,
  UpdateUserPreferencesDto,
  UpdateNotificationPreferencesDto,
  UpdateDashboardConfigDto,
  UpdateThemePreferencesDto,
  BulkUpdateUserPreferencesDto,
} from './dto/user-preferences.dto';
import {
  CreateSecurityConfigDto,
  UpdateSecurityConfigDto,
  UpdatePasswordPolicyDto,
  UpdateSessionConfigDto,
  UpdateTwoFactorConfigDto,
  AddAccessControlRuleDto,
  AddIPRestrictionDto,
} from './dto/security-config.dto';
import {
  CreateNotificationConfigDto,
  UpdateNotificationConfigDto,
  AddNotificationRuleDto,
  UpdateNotificationRuleDto,
  UpdateGlobalToggleDto,
  AddNotificationTemplateDto,
  TestNotificationDto,
} from './dto/notification-config.dto';
import {
  CreateIntegrationConfigDto,
  UpdateIntegrationConfigDto,
  CreateEmailServerConfigDto,
  UpdateEmailServerConfigDto,
  CreateCalendarIntegrationDto,
  UpdateCalendarIntegrationDto,
  AddApiKeyDto,
  UpdateApiKeyDto,
  AddWebhookDto,
  UpdateWebhookDto,
  CreateBackupConfigDto,
  UpdateBackupConfigDto,
  TestConnectionDto,
} from './dto/integration-config.dto';
import { UpdateMemberProfileDto } from './dto/update-member-profile.dto';
import { CreateCompanyPolicyDto, UpdateCompanyPolicyDto, BulkUpdatePoliciesDto } from './dto/company-policy.dto';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(
    private readonly companySettingsService: CompanySettingsService,
    private readonly userPreferencesService: UserPreferencesService,
    private readonly memberProfileService: MemberProfileService,
    private readonly securityService: SecurityService,
    private readonly notificationService: NotificationService,
    private readonly integrationService: IntegrationService,
    private readonly auditService: ConfigurationAuditService,
    private readonly companyPolicyService: CompanyPolicyService,
  ) {}

  // ==================== Company Settings ====================

  @Get('company/:companyId')
  @ApiOperation({ summary: 'Get company settings' })
  @ApiResponse({ status: 200, description: 'Company settings retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getCompanySettings(@Param('companyId') companyId: string) {
    return await this.companySettingsService.getOrCreateDefault(companyId);
  }

  @Post('company/:companyId')
  @ApiOperation({ summary: 'Create company settings' })
  @ApiResponse({ status: 201, description: 'Company settings created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async createCompanySettings(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateCompanySettingsDto,
  ) {
    return await this.companySettingsService.create(companyId, createDto);
  }

  @Put('company/:companyId')
  @ApiOperation({ summary: 'Update company settings' })
  @ApiResponse({ status: 200, description: 'Company settings updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateCompanySettings(
    @Param('companyId') companyId: string,
    @Body() updateDto: UpdateCompanySettingsDto,
  ) {
    return await this.companySettingsService.update(companyId, updateDto);
  }

  @Patch('company/:companyId/branding')
  @ApiOperation({ summary: 'Update company branding' })
  @ApiResponse({ status: 200, description: 'Company branding updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateBranding(
    @Param('companyId') companyId: string,
    @Body() brandingDto: UpdateBrandingDto,
  ) {
    return await this.companySettingsService.updateBranding(companyId, brandingDto);
  }

  @Patch('company/:companyId/policies')
  @ApiOperation({ summary: 'Update company policies' })
  @ApiResponse({ status: 200, description: 'Company policies updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updatePolicies(
    @Param('companyId') companyId: string,
    @Body() policiesDto: UpdatePoliciesDto,
  ) {
    return await this.companySettingsService.updatePolicies(companyId, policiesDto);
  }

  @Patch('company/:companyId/localization')
  @ApiOperation({ summary: 'Update company localization' })
  @ApiResponse({ status: 200, description: 'Company localization updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateLocalization(
    @Param('companyId') companyId: string,
    @Body() localizationDto: UpdateLocalizationDto,
  ) {
    return await this.companySettingsService.updateLocalization(companyId, localizationDto);
  }

  @Patch('company/:companyId/notifications')
  @ApiOperation({ summary: 'Update company notification settings' })
  @ApiResponse({ status: 200, description: 'Company notification settings updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateNotifications(
    @Param('companyId') companyId: string,
    @Body() notificationsDto: UpdateNotificationsDto,
  ) {
    return await this.companySettingsService.updateNotifications(companyId, notificationsDto);
  }

  @Delete('company/:companyId')
  @ApiOperation({ summary: 'Delete company settings' })
  @ApiResponse({ status: 204, description: 'Company settings deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deleteCompanySettings(@Param('companyId') companyId: string) {
    await this.companySettingsService.delete(companyId);
  }

  // ==================== User Preferences ====================

  @Get('preferences/:userId')
  @ApiOperation({ summary: 'Get user preferences' })
  @ApiResponse({ status: 200, description: 'User preferences retrieved successfully' })
  async getUserPreferences(@Param('userId') userId: string, @Request() req: any) {
    // Users can only access their own preferences unless they're admin/HR
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot access other user preferences');
    }
    return await this.userPreferencesService.getOrCreateWithDefaults(userId);
  }

  @Post('preferences/:userId')
  @ApiOperation({ summary: 'Create user preferences' })
  @ApiResponse({ status: 201, description: 'User preferences created successfully' })
  async createUserPreferences(
    @Param('userId') userId: string,
    @Body() createDto: CreateUserPreferencesDto,
    @Request() req: any,
  ) {
    // Users can only create their own preferences unless they're admin/HR
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot create preferences for other users');
    }
    return await this.userPreferencesService.create(userId, createDto);
  }

  @Put('preferences/:userId')
  @ApiOperation({ summary: 'Update user preferences' })
  @ApiResponse({ status: 200, description: 'User preferences updated successfully' })
  async updateUserPreferences(
    @Param('userId') userId: string,
    @Body() updateDto: UpdateUserPreferencesDto,
    @Request() req: any,
  ) {
    // Users can only update their own preferences unless they're admin/HR
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user preferences');
    }
    
    // Ensure preferences exist before updating
    await this.userPreferencesService.getOrCreateWithDefaults(userId);
    return await this.userPreferencesService.update(userId, updateDto);
  }

  @Patch('preferences/:userId/notifications')
  @ApiOperation({ summary: 'Update user notification preferences' })
  @ApiResponse({ status: 200, description: 'User notification preferences updated successfully' })
  async updateNotificationPreferences(
    @Param('userId') userId: string,
    @Body() notificationsDto: UpdateNotificationPreferencesDto,
    @Request() req: any,
  ) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user preferences');
    }
    return await this.userPreferencesService.updateNotifications(userId, notificationsDto.notifications);
  }

  @Patch('preferences/:userId/dashboard')
  @ApiOperation({ summary: 'Update user dashboard preferences' })
  @ApiResponse({ status: 200, description: 'User dashboard preferences updated successfully' })
  async updateDashboardPreferences(
    @Param('userId') userId: string,
    @Body() dashboardDto: UpdateDashboardConfigDto,
    @Request() req: any,
  ) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user preferences');
    }
    return await this.userPreferencesService.updateDashboard(userId, dashboardDto.dashboard);
  }

  @Patch('preferences/:userId/theme')
  @ApiOperation({ summary: 'Update user theme preferences' })
  @ApiResponse({ status: 200, description: 'User theme preferences updated successfully' })
  async updateThemePreferences(
    @Param('userId') userId: string,
    @Body() themeDto: UpdateThemePreferencesDto,
    @Request() req: any,
  ) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user preferences');
    }
    return await this.userPreferencesService.updateTheme(userId, themeDto.theme);
  }

  @Post('preferences/:userId/reset')
  @ApiOperation({ summary: 'Reset user preferences to defaults' })
  @ApiResponse({ status: 200, description: 'User preferences reset successfully' })
  async resetUserPreferences(@Param('userId') userId: string, @Request() req: any) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot reset other user preferences');
    }
    return await this.userPreferencesService.resetToDefaults(userId);
  }

  @Patch('preferences/:userId/bulk')
  @ApiOperation({ summary: 'Bulk update user preferences' })
  @ApiResponse({ status: 200, description: 'User preferences updated successfully' })
  async bulkUpdateUserPreferences(
    @Param('userId') userId: string,
    @Body() bulkUpdateDto: BulkUpdateUserPreferencesDto,
    @Request() req: any,
  ) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user preferences');
    }
    return await this.userPreferencesService.bulkUpdatePreferences(userId, bulkUpdateDto);
  }

  @Delete('preferences/:userId')
  @ApiOperation({ summary: 'Delete user preferences' })
  @ApiResponse({ status: 204, description: 'User preferences deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteUserPreferences(@Param('userId') userId: string, @Request() req: any) {
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot delete other user preferences');
    }
    await this.userPreferencesService.delete(userId);
  }

  // ==================== Member Profile ====================

  @Get('profile/:companyId/:userId')
  @ApiOperation({ summary: 'Get member profile' })
  @ApiResponse({ status: 200, description: 'Member profile retrieved successfully' })
  async getMemberProfile(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Request() req: any,
  ) {
    // Users can only access their own profile unless they're admin/HR
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot access other user profiles');
    }
    return await this.memberProfileService.getMemberProfile(userId, companyId);
  }

  @Put('profile/:companyId/:userId')
  @ApiOperation({ summary: 'Update member profile' })
  @ApiResponse({ status: 200, description: 'Member profile updated successfully' })
  async updateMemberProfile(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Body() updateDto: UpdateMemberProfileDto,
    @Request() req: any,
  ) {
    // Users can only update their own profile unless they're admin/HR
    if (req.user.id !== userId && !['ADMIN', 'HR'].includes(req.user.role)) {
      throw new Error('Forbidden: Cannot update other user profiles');
    }
    return await this.memberProfileService.updateMemberProfile(userId, companyId, updateDto);
  }

  // ==================== Security Settings ====================

  @Get('security/:companyId')
  @ApiOperation({ summary: 'Get security policy' })
  @ApiResponse({ status: 200, description: 'Security policy retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getSecurityPolicy(@Param('companyId') companyId: string) {
    return await this.securityService.getOrCreateDefault(companyId);
  }

  @Post('security/:companyId')
  @ApiOperation({ summary: 'Create security policy' })
  @ApiResponse({ status: 201, description: 'Security policy created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async createSecurityPolicy(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateSecurityConfigDto,
  ) {
    return await this.securityService.create(companyId, createDto);
  }

  @Put('security/:companyId')
  @ApiOperation({ summary: 'Update security policy' })
  @ApiResponse({ status: 200, description: 'Security policy updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updateSecurityPolicy(
    @Param('companyId') companyId: string,
    @Body() updateDto: UpdateSecurityConfigDto,
  ) {
    return await this.securityService.update(companyId, updateDto);
  }

  @Patch('security/:companyId/password-policy')
  @ApiOperation({ summary: 'Update password policy' })
  @ApiResponse({ status: 200, description: 'Password policy updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updatePasswordPolicy(
    @Param('companyId') companyId: string,
    @Body() passwordPolicyDto: UpdatePasswordPolicyDto,
  ) {
    return await this.securityService.updatePasswordPolicy(companyId, passwordPolicyDto.passwordPolicy);
  }

  @Patch('security/:companyId/session-config')
  @ApiOperation({ summary: 'Update session configuration' })
  @ApiResponse({ status: 200, description: 'Session configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updateSessionConfig(
    @Param('companyId') companyId: string,
    @Body() sessionConfigDto: UpdateSessionConfigDto,
  ) {
    return await this.securityService.updateSessionConfig(companyId, sessionConfigDto.sessionConfig);
  }

  @Patch('security/:companyId/two-factor')
  @ApiOperation({ summary: 'Update two-factor authentication configuration' })
  @ApiResponse({ status: 200, description: 'Two-factor configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updateTwoFactorConfig(
    @Param('companyId') companyId: string,
    @Body() twoFactorDto: UpdateTwoFactorConfigDto,
  ) {
    return await this.securityService.updateTwoFactorConfig(companyId, twoFactorDto.twoFactorConfig);
  }

  @Post('security/:companyId/access-control')
  @ApiOperation({ summary: 'Add access control rule' })
  @ApiResponse({ status: 201, description: 'Access control rule added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async addAccessControlRule(
    @Param('companyId') companyId: string,
    @Body() accessControlDto: AddAccessControlRuleDto,
  ) {
    return await this.securityService.addAccessControlRule(companyId, accessControlDto.rule);
  }

  @Delete('security/:companyId/access-control/:ruleIndex')
  @ApiOperation({ summary: 'Remove access control rule' })
  @ApiResponse({ status: 200, description: 'Access control rule removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async removeAccessControlRule(
    @Param('companyId') companyId: string,
    @Param('ruleIndex') ruleIndex: string,
  ) {
    return await this.securityService.removeAccessControlRule(companyId, parseInt(ruleIndex));
  }

  @Post('security/:companyId/ip-restriction')
  @ApiOperation({ summary: 'Add IP restriction' })
  @ApiResponse({ status: 201, description: 'IP restriction added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async addIPRestriction(
    @Param('companyId') companyId: string,
    @Body() ipRestrictionDto: AddIPRestrictionDto,
  ) {
    return await this.securityService.addIPRestriction(companyId, ipRestrictionDto.restriction);
  }

  @Delete('security/:companyId/ip-restriction/:restrictionIndex')
  @ApiOperation({ summary: 'Remove IP restriction' })
  @ApiResponse({ status: 200, description: 'IP restriction removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async removeIPRestriction(
    @Param('companyId') companyId: string,
    @Param('restrictionIndex') restrictionIndex: string,
  ) {
    return await this.securityService.removeIPRestriction(companyId, parseInt(restrictionIndex));
  }

  @Post('security/:companyId/validate-password')
  @ApiOperation({ summary: 'Validate password against policy' })
  @ApiResponse({ status: 200, description: 'Password validation result' })
  async validatePassword(
    @Param('companyId') companyId: string,
    @Body() body: { password: string },
  ) {
    const policy = await this.securityService.getOrCreateDefault(companyId);
    return await this.securityService.validatePassword(body.password, policy.passwordPolicy);
  }

  @Delete('security/:companyId')
  @ApiOperation({ summary: 'Delete security policy' })
  @ApiResponse({ status: 204, description: 'Security policy deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deleteSecurityPolicy(@Param('companyId') companyId: string) {
    await this.securityService.delete(companyId);
  }

  // ==================== Notification Settings ====================

  @Get('notifications/:companyId')
  @ApiOperation({ summary: 'Get notification configuration' })
  @ApiResponse({ status: 200, description: 'Notification configuration retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getNotificationConfig(@Param('companyId') companyId: string) {
    return await this.notificationService.getOrCreateDefault(companyId);
  }

  @Post('notifications/:companyId')
  @ApiOperation({ summary: 'Create notification configuration' })
  @ApiResponse({ status: 201, description: 'Notification configuration created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async createNotificationConfig(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateNotificationConfigDto,
  ) {
    return await this.notificationService.createConfig(companyId, createDto);
  }

  @Put('notifications/:companyId')
  @ApiOperation({ summary: 'Update notification configuration' })
  @ApiResponse({ status: 200, description: 'Notification configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateNotificationConfig(
    @Param('companyId') companyId: string,
    @Body() updateDto: UpdateNotificationConfigDto,
  ) {
    return await this.notificationService.update(companyId, updateDto);
  }

  @Post('notifications/:companyId/rules')
  @ApiOperation({ summary: 'Add notification rule' })
  @ApiResponse({ status: 201, description: 'Notification rule added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async addNotificationRule(
    @Param('companyId') companyId: string,
    @Body() ruleDto: AddNotificationRuleDto,
  ) {
    return await this.notificationService.addNotificationRule(companyId, ruleDto.rule);
  }

  @Patch('notifications/:companyId/rules/:ruleIndex')
  @ApiOperation({ summary: 'Update notification rule' })
  @ApiResponse({ status: 200, description: 'Notification rule updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateNotificationRule(
    @Param('companyId') companyId: string,
    @Param('ruleIndex') ruleIndex: string,
    @Body() ruleUpdateDto: UpdateNotificationRuleDto,
  ) {
    return await this.notificationService.updateNotificationRule(
      companyId,
      parseInt(ruleIndex),
      ruleUpdateDto.rule,
    );
  }

  @Delete('notifications/:companyId/rules/:ruleIndex')
  @ApiOperation({ summary: 'Remove notification rule' })
  @ApiResponse({ status: 200, description: 'Notification rule removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async removeNotificationRule(
    @Param('companyId') companyId: string,
    @Param('ruleIndex') ruleIndex: string,
  ) {
    return await this.notificationService.removeNotificationRule(companyId, parseInt(ruleIndex));
  }

  @Patch('notifications/:companyId/global-toggle')
  @ApiOperation({ summary: 'Update global notification toggle' })
  @ApiResponse({ status: 200, description: 'Global notification toggle updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateGlobalToggle(
    @Param('companyId') companyId: string,
    @Body() toggleDto: UpdateGlobalToggleDto,
  ) {
    return await this.notificationService.updateGlobalToggle(
      companyId,
      toggleDto.type,
      toggleDto.enabled,
      toggleDto.overrideUserPreferences,
    );
  }

  @Post('notifications/:companyId/templates')
  @ApiOperation({ summary: 'Add notification template' })
  @ApiResponse({ status: 201, description: 'Notification template added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async addNotificationTemplate(
    @Param('companyId') companyId: string,
    @Body() templateDto: AddNotificationTemplateDto,
  ) {
    return await this.notificationService.addNotificationTemplate(companyId, templateDto.template);
  }

  @Delete('notifications/:companyId/templates/:templateName')
  @ApiOperation({ summary: 'Remove notification template' })
  @ApiResponse({ status: 200, description: 'Notification template removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async removeNotificationTemplate(
    @Param('companyId') companyId: string,
    @Param('templateName') templateName: string,
  ) {
    return await this.notificationService.removeNotificationTemplate(companyId, templateName);
  }

  @Post('notifications/:companyId/test')
  @ApiOperation({ summary: 'Test notification' })
  @ApiResponse({ status: 200, description: 'Test notification sent successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async testNotification(
    @Param('companyId') companyId: string,
    @Body() testDto: TestNotificationDto,
  ) {
    return await this.notificationService.testNotification(
      companyId,
      testDto.type,
      testDto.recipientUserId,
      testDto.testData,
    );
  }

  @Delete('notifications/:companyId')
  @ApiOperation({ summary: 'Delete notification configuration' })
  @ApiResponse({ status: 204, description: 'Notification configuration deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deleteNotificationConfig(@Param('companyId') companyId: string) {
    await this.notificationService.delete(companyId);
  }

  // ==================== Integration Settings ====================

  @Get('integrations/:companyId')
  @ApiOperation({ summary: 'Get all integration configurations' })
  @ApiResponse({ status: 200, description: 'Integration configurations retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getAllIntegrations(@Param('companyId') companyId: string) {
    return await this.integrationService.getAll(companyId);
  }

  @Get('integrations/:companyId/status')
  @ApiOperation({ summary: 'Get integration status overview' })
  @ApiResponse({ status: 200, description: 'Integration status retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getIntegrationStatus(@Param('companyId') companyId: string) {
    return await this.integrationService.getIntegrationStatus(companyId);
  }

  @Get('integrations/:companyId/:configType')
  @ApiOperation({ summary: 'Get integration configuration by type' })
  @ApiResponse({ status: 200, description: 'Integration configuration retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getIntegrationByType(
    @Param('companyId') companyId: string,
    @Param('configType') configType: string,
  ) {
    return await this.integrationService.getByType(companyId, configType);
  }

  @Post('integrations/:companyId')
  @ApiOperation({ summary: 'Create integration configuration' })
  @ApiResponse({ status: 201, description: 'Integration configuration created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async createIntegration(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateIntegrationConfigDto,
  ) {
    return await this.integrationService.create(companyId, createDto);
  }

  @Put('integrations/:companyId/:configType')
  @ApiOperation({ summary: 'Update integration configuration' })
  @ApiResponse({ status: 200, description: 'Integration configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateIntegration(
    @Param('companyId') companyId: string,
    @Param('configType') configType: string,
    @Body() updateDto: UpdateIntegrationConfigDto,
  ) {
    return await this.integrationService.update(companyId, configType, updateDto);
  }

  @Delete('integrations/:companyId/:configType')
  @ApiOperation({ summary: 'Delete integration configuration' })
  @ApiResponse({ status: 200, description: 'Integration configuration deleted successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deleteIntegration(
    @Param('companyId') companyId: string,
    @Param('configType') configType: string,
  ) {
    return await this.integrationService.delete(companyId, configType);
  }

  // ==================== Email Server Configuration ====================

  @Get('integrations/:companyId/email-server')
  @ApiOperation({ summary: 'Get email server configuration' })
  @ApiResponse({ status: 200, description: 'Email server configuration retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getEmailServerConfig(@Param('companyId') companyId: string) {
    return await this.integrationService.getEmailServerConfig(companyId);
  }

  @Post('integrations/:companyId/email-server')
  @ApiOperation({ summary: 'Create email server configuration' })
  @ApiResponse({ status: 201, description: 'Email server configuration created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async createEmailServerConfig(
    @Param('companyId') companyId: string,
    @Body() emailConfigDto: CreateEmailServerConfigDto,
  ) {
    return await this.integrationService.createEmailServerConfig(companyId, emailConfigDto.emailConfig);
  }

  @Put('integrations/:companyId/email-server')
  @ApiOperation({ summary: 'Update email server configuration' })
  @ApiResponse({ status: 200, description: 'Email server configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateEmailServerConfig(
    @Param('companyId') companyId: string,
    @Body() emailConfigDto: UpdateEmailServerConfigDto,
  ) {
    return await this.integrationService.updateEmailServerConfig(companyId, emailConfigDto.emailConfig);
  }

  // ==================== Calendar Integration ====================

  @Get('integrations/:companyId/calendar')
  @ApiOperation({ summary: 'Get calendar integrations' })
  @ApiResponse({ status: 200, description: 'Calendar integrations retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getCalendarIntegrations(@Param('companyId') companyId: string) {
    return await this.integrationService.getCalendarIntegrations(companyId);
  }

  @Post('integrations/:companyId/calendar')
  @ApiOperation({ summary: 'Create calendar integration' })
  @ApiResponse({ status: 201, description: 'Calendar integration created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async createCalendarIntegration(
    @Param('companyId') companyId: string,
    @Body() calendarDto: CreateCalendarIntegrationDto,
  ) {
    return await this.integrationService.createCalendarIntegration(companyId, calendarDto.calendarConfig);
  }

  @Put('integrations/:companyId/calendar/:provider')
  @ApiOperation({ summary: 'Update calendar integration' })
  @ApiResponse({ status: 200, description: 'Calendar integration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateCalendarIntegration(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
    @Body() calendarDto: UpdateCalendarIntegrationDto,
  ) {
    return await this.integrationService.updateCalendarIntegration(companyId, provider, calendarDto.calendarConfig);
  }

  // ==================== API Key Management ====================

  @Get('integrations/:companyId/api-keys')
  @ApiOperation({ summary: 'Get API keys' })
  @ApiResponse({ status: 200, description: 'API keys retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getApiKeys(@Param('companyId') companyId: string) {
    return await this.integrationService.getApiKeys(companyId);
  }

  @Post('integrations/:companyId/api-keys')
  @ApiOperation({ summary: 'Add API key' })
  @ApiResponse({ status: 201, description: 'API key added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async addApiKey(
    @Param('companyId') companyId: string,
    @Body() apiKeyDto: AddApiKeyDto,
  ) {
    return await this.integrationService.addApiKey(companyId, apiKeyDto.apiKey);
  }

  @Put('integrations/:companyId/api-keys/:keyId')
  @ApiOperation({ summary: 'Update API key' })
  @ApiResponse({ status: 200, description: 'API key updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateApiKey(
    @Param('companyId') companyId: string,
    @Param('keyId') keyId: string,
    @Body() apiKeyDto: UpdateApiKeyDto,
  ) {
    return await this.integrationService.updateApiKey(companyId, keyId, apiKeyDto.apiKey);
  }

  @Delete('integrations/:companyId/api-keys/:keyId')
  @ApiOperation({ summary: 'Remove API key' })
  @ApiResponse({ status: 200, description: 'API key removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async removeApiKey(
    @Param('companyId') companyId: string,
    @Param('keyId') keyId: string,
  ) {
    return await this.integrationService.removeApiKey(companyId, keyId);
  }

  // ==================== Webhook Management ====================

  @Get('integrations/:companyId/webhooks')
  @ApiOperation({ summary: 'Get webhooks' })
  @ApiResponse({ status: 200, description: 'Webhooks retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getWebhooks(@Param('companyId') companyId: string) {
    return await this.integrationService.getWebhooks(companyId);
  }

  @Post('integrations/:companyId/webhooks')
  @ApiOperation({ summary: 'Add webhook' })
  @ApiResponse({ status: 201, description: 'Webhook added successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async addWebhook(
    @Param('companyId') companyId: string,
    @Body() webhookDto: AddWebhookDto,
  ) {
    return await this.integrationService.addWebhook(companyId, webhookDto.webhook);
  }

  @Put('integrations/:companyId/webhooks/:webhookId')
  @ApiOperation({ summary: 'Update webhook' })
  @ApiResponse({ status: 200, description: 'Webhook updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updateWebhook(
    @Param('companyId') companyId: string,
    @Param('webhookId') webhookId: string,
    @Body() webhookDto: UpdateWebhookDto,
  ) {
    return await this.integrationService.updateWebhook(companyId, webhookId, webhookDto.webhook);
  }

  @Delete('integrations/:companyId/webhooks/:webhookId')
  @ApiOperation({ summary: 'Remove webhook' })
  @ApiResponse({ status: 200, description: 'Webhook removed successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async removeWebhook(
    @Param('companyId') companyId: string,
    @Param('webhookId') webhookId: string,
  ) {
    return await this.integrationService.removeWebhook(companyId, webhookId);
  }

  // ==================== Backup Configuration ====================

  @Get('integrations/:companyId/backup')
  @ApiOperation({ summary: 'Get backup configuration' })
  @ApiResponse({ status: 200, description: 'Backup configuration retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getBackupConfig(@Param('companyId') companyId: string) {
    return await this.integrationService.getBackupConfig(companyId);
  }

  @Post('integrations/:companyId/backup')
  @ApiOperation({ summary: 'Create backup configuration' })
  @ApiResponse({ status: 201, description: 'Backup configuration created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async createBackupConfig(
    @Param('companyId') companyId: string,
    @Body() backupDto: CreateBackupConfigDto,
  ) {
    return await this.integrationService.createBackupConfig(companyId, backupDto.backupConfig);
  }

  @Put('integrations/:companyId/backup')
  @ApiOperation({ summary: 'Update backup configuration' })
  @ApiResponse({ status: 200, description: 'Backup configuration updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async updateBackupConfig(
    @Param('companyId') companyId: string,
    @Body() backupDto: UpdateBackupConfigDto,
  ) {
    return await this.integrationService.updateBackupConfig(companyId, backupDto.backupConfig);
  }

  // ==================== Connection Testing ====================

  @Post('integrations/:companyId/test-connection')
  @ApiOperation({ summary: 'Test integration connection' })
  @ApiResponse({ status: 200, description: 'Connection test completed' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async testConnection(
    @Param('companyId') companyId: string,
    @Body() testDto: TestConnectionDto,
  ) {
    return await this.integrationService.testConnection(companyId, testDto);
  }

  // ==================== Audit Logging ====================

  @Get('audit/:companyId')
  @ApiOperation({ summary: 'Get audit logs' })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getAuditLogs(
    @Param('companyId') companyId: string,
    @Request() req: any,
  ) {
    const { userId, action, entityType, entityId, startDate, endDate, limit, offset } = req.query;
    
    return await this.auditService.queryAuditLogs({
      companyId,
      userId,
      action,
      entityType,
      entityId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });
  }

  @Get('audit/:companyId/recent')
  @ApiOperation({ summary: 'Get recent audit logs' })
  @ApiResponse({ status: 200, description: 'Recent audit logs retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getRecentAuditLogs(
    @Param('companyId') companyId: string,
    @Request() req: any,
  ) {
    const limit = req.query.limit ? parseInt(req.query.limit) : 10;
    return await this.auditService.getRecentAuditLogs(companyId, limit);
  }

  @Get('audit/:companyId/statistics')
  @ApiOperation({ summary: 'Get audit statistics' })
  @ApiResponse({ status: 200, description: 'Audit statistics retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getAuditStatistics(
    @Param('companyId') companyId: string,
    @Request() req: any,
  ) {
    const days = req.query.days ? parseInt(req.query.days) : 30;
    return await this.auditService.getAuditStatistics(companyId, days);
  }

  @Get('audit/:companyId/entity/:entityType/:entityId')
  @ApiOperation({ summary: 'Get audit history for specific entity' })
  @ApiResponse({ status: 200, description: 'Entity audit history retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getEntityAuditHistory(
    @Param('companyId') companyId: string,
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
    @Request() req: any,
  ) {
    const limit = req.query.limit ? parseInt(req.query.limit) : 20;
    return await this.auditService.getEntityAuditHistory(companyId, entityType, entityId, limit);
  }

  @Get('audit/:companyId/user/:userId')
  @ApiOperation({ summary: 'Get audit logs for specific user' })
  @ApiResponse({ status: 200, description: 'User audit logs retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getUserAuditLogs(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Request() req: any,
  ) {
    const { startDate, endDate, limit } = req.query;
    
    return await this.auditService.getUserAuditLogs(
      companyId,
      userId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
      limit ? parseInt(limit) : undefined,
    );
  }

  @Post('audit/:companyId/export')
  @ApiOperation({ summary: 'Export audit logs' })
  @ApiResponse({ status: 200, description: 'Audit logs exported successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async exportAuditLogs(
    @Param('companyId') companyId: string,
    @Body() filterDto: any,
  ) {
    return await this.auditService.exportAuditLogs({
      companyId,
      ...filterDto,
      startDate: filterDto.startDate ? new Date(filterDto.startDate) : undefined,
      endDate: filterDto.endDate ? new Date(filterDto.endDate) : undefined,
    });
  }

  @Delete('audit/:companyId/archive')
  @ApiOperation({ summary: 'Archive old audit logs' })
  @ApiResponse({ status: 200, description: 'Old audit logs archived successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async archiveOldAuditLogs(
    @Param('companyId') companyId: string,
    @Request() req: any,
  ) {
    const retentionDays = req.query.retentionDays ? parseInt(req.query.retentionDays) : 365;
    return await this.auditService.archiveOldLogs(companyId, retentionDays);
  }

  // ==================== Company Policies ====================

  @Get('policies/:companyId')
  @ApiOperation({ summary: 'Get all company policies' })
  @ApiResponse({ status: 200, description: 'Company policies retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getAllPolicies(@Param('companyId') companyId: string) {
    return await this.companyPolicyService.getAllPolicies(companyId);
  }

  @Get('policies/:companyId/:policyKey')
  @ApiOperation({ summary: 'Get specific company policy' })
  @ApiResponse({ status: 200, description: 'Company policy retrieved successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async getPolicy(
    @Param('companyId') companyId: string,
    @Param('policyKey') policyKey: string,
  ) {
    return await this.companyPolicyService.getPolicy(companyId, policyKey);
  }

  @Post('policies/:companyId')
  @ApiOperation({ summary: 'Create new company policy' })
  @ApiResponse({ status: 201, description: 'Company policy created successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async createPolicy(
    @Param('companyId') companyId: string,
    @Body() createDto: CreateCompanyPolicyDto,
    @Request() req: any,
  ) {
    return await this.companyPolicyService.createPolicy(companyId, createDto, req.user.id);
  }

  @Put('policies/:companyId/:policyKey')
  @ApiOperation({ summary: 'Update company policy' })
  @ApiResponse({ status: 200, description: 'Company policy updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async updatePolicy(
    @Param('companyId') companyId: string,
    @Param('policyKey') policyKey: string,
    @Body() updateDto: UpdateCompanyPolicyDto,
    @Request() req: any,
  ) {
    return await this.companyPolicyService.updatePolicy(companyId, policyKey, updateDto, req.user.id);
  }

  @Patch('policies/:companyId/:policyKey/toggle')
  @ApiOperation({ summary: 'Toggle company policy on/off' })
  @ApiResponse({ status: 200, description: 'Company policy toggled successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async togglePolicy(
    @Param('companyId') companyId: string,
    @Param('policyKey') policyKey: string,
    @Request() req: any,
  ) {
    return await this.companyPolicyService.togglePolicy(companyId, policyKey, req.user.id);
  }

  @Patch('policies/:companyId/bulk')
  @ApiOperation({ summary: 'Bulk update company policies' })
  @ApiResponse({ status: 200, description: 'Company policies updated successfully' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  async bulkUpdatePolicies(
    @Param('companyId') companyId: string,
    @Body() bulkUpdateDto: BulkUpdatePoliciesDto,
    @Request() req: any,
  ) {
    return await this.companyPolicyService.bulkUpdatePolicies(
      companyId,
      bulkUpdateDto.policies,
      req.user.id,
    );
  }

  @Delete('policies/:companyId/:policyKey')
  @ApiOperation({ summary: 'Delete company policy' })
  @ApiResponse({ status: 204, description: 'Company policy deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async deletePolicy(
    @Param('companyId') companyId: string,
    @Param('policyKey') policyKey: string,
  ) {
    await this.companyPolicyService.deletePolicy(companyId, policyKey);
  }
}