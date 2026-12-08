import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Settings as SettingsIcon,
  Building2,
  User,
  Shield,
  Bell,
  FileText,
  Activity,
  Save,
  Moon,
  Sun,
  Globe,
  Clock,
  Palette,
  Lock,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { settingsApi, authApi } from '@/lib/api';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Settings data
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [userPreferences, setUserPreferences] = useState<any>(null);
  const [memberProfile, setMemberProfile] = useState<any>(null);
  const [securityPolicy, setSecurityPolicy] = useState<any>(null);
  const [notificationConfig, setNotificationConfig] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  
  // Load data on component mount
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const startTimeout = () => {
      timeoutId = setTimeout(() => {
        if (loading) {
          console.warn('Settings loading timeout - forcing completion');
          setLoading(false);
          toast({
            title: 'Loading Timeout',
            description: 'Settings took too long to load. Some data may be missing.',
            variant: 'destructive',
          });
        }
      }, 15000); // Increased to 15 seconds to give more time
    };

    // Check if user data needs to be refreshed
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId && user?.id) {
      console.log('User data missing companyId, attempting to refresh...');
      refreshUserData();
    } else if (companyId && user?.id) {
      startTimeout(); // Only start timeout if we have valid user data
      loadAllSettings().finally(() => {
        // Clear timeout when loading completes (success or failure)
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
      });
    } else {
      // No valid user data, don't start loading
      setLoading(false);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [user?.id, user?.companyId, user?.company?.id]); // Add dependencies to re-run when user data changes

  const refreshUserData = async () => {
    try {
      console.log('Refreshing user data...');
      const response = await authApi.me();
      const userData = response.data;
      
      console.log('Fresh user data received:', userData);
      
      // Transform the user data to include companyId for compatibility
      const transformedUser = {
        ...userData,
        role: userData.memberships?.[0]?.role || 'EMPLOYEE',
        company: userData.memberships?.[0]?.company,
        companyId: userData.memberships?.[0]?.company?.id,
      };
      
      console.log('Transformed user data:', transformedUser);
      
      updateUser(transformedUser);
      toast({
        title: 'Session Refreshed',
        description: 'Your user data has been updated. Loading settings...',
      });
      
      // Reload settings with fresh user data
      setTimeout(() => {
        loadAllSettings();
      }, 500);
    } catch (error) {
      console.error('Failed to refresh user data:', error);
      setLoading(false);
      toast({
        title: 'Refresh Failed',
        description: 'Unable to refresh session data. Please log out and log back in.',
        variant: 'destructive',
      });
    }
  };

  const loadAllSettings = async () => {
    // Handle both old and new user data formats
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId) {
      console.error('No companyId found in user:', user);
      setLoading(false);
      toast({
        title: 'Session Data Outdated',
        description: 'Your session data needs to be refreshed. Click "Refresh Session" to continue.',
        variant: 'destructive',
      });
      return;
    }
    
    console.log('🔄 Starting settings load process...');
    setLoading(true);
    console.log('Loading settings for companyId:', companyId, 'userId:', user.id);
    
    try {
      console.log('📡 Collecting API responses...');
      // Collect all API responses first, then update state in batch
      const responses = await collectAllSettingsResponses(companyId, user.id, user.role);
      console.log('✅ API responses collected successfully');
      
      console.log('🔄 Transforming responses...');
      // Transform and batch update all state at once
      const transformedData = transformAllResponses(responses);
      console.log('✅ Data transformation completed');
      
      console.log('🔄 Updating state...');
      batchUpdateSettingsState(transformedData);
      console.log('✅ State update completed');
      
      // Log actual loaded data (not null values)
      console.log('=== SETTINGS DEBUG INFO ===');
      console.log('User:', user);
      console.log('Loaded Data:', transformedData);
      console.log('Company Settings Loaded:', !!transformedData.companySettings);
      console.log('User Preferences Loaded:', !!transformedData.userPreferences);
      console.log('Member Profile Loaded:', !!transformedData.memberProfile);
      console.log('Security Policy Loaded:', !!transformedData.securityPolicy);
      console.log('Notification Config Loaded:', !!transformedData.notificationConfig);
      console.log('Integration Configs Count:', transformedData.integrationConfigs?.length || 0);
      console.log('Audit Logs Count:', transformedData.auditLogs?.length || 0);
      console.log('=== END DEBUG INFO ===');
      
      // Handle any critical failures
      const criticalFailures = [
        responses.companySettings,
        responses.userPreferences,
        responses.memberProfile
      ].filter(response => !response.success);
      
      if (criticalFailures.length > 0) {
        console.warn('⚠️ Some critical settings failed to load:', criticalFailures);
        toast({
          title: 'Warning',
          description: 'Some settings could not be loaded. Using default values.',
          variant: 'default', // Changed from 'destructive' to 'default' to be less alarming
        });
      } else {
        console.log('✅ All settings loaded successfully');
      }
    } catch (error) {
      console.error('❌ Failed to load settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load settings. Please refresh the page.',
        variant: 'destructive',
      });
    } finally {
      console.log('🏁 Settings load process completed, setting loading to false');
      setLoading(false);
    }
  };

  // New function to collect all API responses without updating state
  const collectAllSettingsResponses = async (companyId: string, userId: string, userRole: string) => {
    const responses = await Promise.allSettled([
      collectCompanySettings(companyId),
      collectUserPreferences(userId),
      collectMemberProfile(userId, companyId),
      collectSecurityPolicy(companyId, userRole),
      collectNotificationConfig(companyId, userRole),
      collectRecentAuditLogs(companyId, userRole),
    ]);

    return {
      companySettings: responses[0].status === 'fulfilled' ? responses[0].value : { success: false, error: responses[0].reason },
      userPreferences: responses[1].status === 'fulfilled' ? responses[1].value : { success: false, error: responses[1].reason },
      memberProfile: responses[2].status === 'fulfilled' ? responses[2].value : { success: false, error: responses[2].reason },
      securityPolicy: responses[3].status === 'fulfilled' ? responses[3].value : { success: false, error: responses[3].reason },
      notificationConfig: responses[4].status === 'fulfilled' ? responses[4].value : { success: false, error: responses[4].reason },
      auditLogs: responses[5].status === 'fulfilled' ? responses[5].value : { success: false, error: responses[5].reason },
    };
  };

  // Transform all responses to frontend format
  const transformAllResponses = (responses: any) => {
    return {
      companySettings: responses.companySettings.success ? responses.companySettings.data : null,
      userPreferences: responses.userPreferences.success ? responses.userPreferences.data : null,
      memberProfile: responses.memberProfile.success ? responses.memberProfile.data : null,
      securityPolicy: responses.securityPolicy.success ? responses.securityPolicy.data : null,
      notificationConfig: responses.notificationConfig.success ? responses.notificationConfig.data : null,
      auditLogs: responses.auditLogs.success ? responses.auditLogs.data : [],
    };
  };

  // Batch update all state variables at once
  const batchUpdateSettingsState = (data: any) => {
    console.log('Batch updating state with:', data);
    
    // Update all state variables synchronously - always update, even if null
    setCompanySettings(data.companySettings);
    setUserPreferences(data.userPreferences);
    setMemberProfile(data.memberProfile);
    setSecurityPolicy(data.securityPolicy);
    setNotificationConfig(data.notificationConfig);
    setAuditLogs(data.auditLogs || []);
    
    console.log('State batch update completed');
  };

  const loadCompanySettings = async () => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId) return;
    try {
      console.log('Loading company settings for:', companyId);
      const response = await settingsApi.getCompanySettings(companyId);
      console.log('Company settings response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      const transformedSettings = {
        workingHours: (backendData.workingHours as any) || {
          monday: { start: '09:00', end: '17:00', isWorkingDay: true },
          tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
          friday: { start: '09:00', end: '17:00', isWorkingDay: true },
          saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
          sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
        },
        timezone: backendData.timezone || 'Asia/Kolkata',
        currency: backendData.currency || 'INR',
        dateFormat: backendData.dateFormat || 'DD/MM/YYYY',
        language: backendData.language || 'en',
        branding: (backendData.branding as any) || {
          primaryColor: '#3b82f6',
          secondaryColor: '#64748b',
          logoUrl: '',
          companyName: '',
          tagline: '',
        },
        policies: (backendData.policies as any) || {
          leaveApprovalRequired: true,
          attendanceTrackingEnabled: true,
          overtimeCalculationEnabled: false,
          holidayCalendarEnabled: true,
          probationPeriodDays: 90,
        },
        notifications: (backendData.notifications as any) || {
          emailNotificationsEnabled: true,
          smsNotificationsEnabled: false,
          pushNotificationsEnabled: true,
          digestFrequency: 'daily',
        },
      };
      
      console.log('Transformed company settings:', transformedSettings);
      setCompanySettings(transformedSettings);
    } catch (error) {
      console.error('Failed to load company settings:', error);
      console.error('Error details:', error.response?.data);
      
      // Only show error toast for real errors, not missing settings
      if (error.response?.status !== 404) {
        toast({
          title: 'Warning',
          description: 'Failed to load company settings. Using default values.',
          variant: 'destructive',
        });
      }
      
      // Set default company settings
      setCompanySettings({
        workingHours: {
          monday: { start: '09:00', end: '17:00', isWorkingDay: true },
          tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
          friday: { start: '09:00', end: '17:00', isWorkingDay: true },
          saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
          sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
        },
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        dateFormat: 'DD/MM/YYYY',
        language: 'en',
      });
    }
  };

  const loadUserPreferences = async () => {
    if (!user?.id) return;
    try {
      console.log('Loading user preferences for:', user.id);
      const response = await settingsApi.getUserPreferences(user.id);
      console.log('User preferences response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      const transformedPreferences = {
        theme: (backendData.theme as any)?.mode || 'light', // Changed from 'system' to 'light' to match backend
        language: backendData.language || 'en',
        timezone: backendData.timezone || 'Asia/Kolkata',
        dateFormat: backendData.dateFormat || 'YYYY-MM-DD', // Use backend default format
        notifications: {
          email: (backendData.notifications as any)?.email ?? true,
          push: (backendData.notifications as any)?.push ?? true,
          sms: (backendData.notifications as any)?.sms ?? false,
          leaveRequests: (backendData.notifications as any)?.leaveRequests ?? true,
          projectUpdates: (backendData.notifications as any)?.projectUpdates ?? true,
          attendanceReminders: (backendData.notifications as any)?.attendanceReminders ?? true,
          holidayNotifications: (backendData.notifications as any)?.holidayNotifications ?? true,
        },
        display: {
          compactMode: (backendData.dashboard as any)?.compactMode ?? false,
          showAvatars: true, // This is frontend-only
          animationsEnabled: true, // This is frontend-only
        },
        dashboard: {
          layout: (backendData.dashboard as any)?.layout || 'default',
          widgets: (backendData.dashboard as any)?.widgets || ['attendance', 'leaves', 'projects', 'announcements'],
          refreshInterval: 300, // This is frontend-only
          showQuickActions: (backendData.dashboard as any)?.showQuickActions ?? true,
          defaultView: 'overview', // This is frontend-only
          compactMode: (backendData.dashboard as any)?.compactMode ?? false,
          showWelcomeMessage: (backendData.dashboard as any)?.showWelcomeMessage ?? true,
        },
        profile: {
          firstName: user?.firstName || '',
          lastName: user?.lastName || '',
          bio: '', // This would come from user profile, not preferences
          phoneNumber: '', // This would come from user profile, not preferences
          linkedinUrl: '', // This would come from user profile, not preferences
          githubUrl: '', // This would come from user profile, not preferences
          personalWebsite: '', // This would come from user profile, not preferences
        },
      };
      
      console.log('Transformed preferences:', transformedPreferences);
      setUserPreferences(transformedPreferences);
    } catch (error) {
      console.error('Failed to load user preferences:', error);
      console.error('Error details:', error.response?.data);
      
      // Only set defaults if there's a real error (not just missing preferences)
      if (error.response?.status !== 404) {
        toast({
          title: 'Warning',
          description: 'Failed to load user preferences. Using default values.',
          variant: 'destructive',
        });
      }
      
      // Set default user preferences with correct field names matching backend DTO
      setUserPreferences({
        theme: 'light', // Changed from 'system' to 'light'
        language: 'en',
        timezone: 'Asia/Kolkata',
        dateFormat: 'YYYY-MM-DD', // Use backend default format
        notifications: {
          email: true,
          push: true,
          sms: false,
          leaveRequests: true,
          projectUpdates: true,
          attendanceReminders: true,
          holidayNotifications: true,
        },
        display: {
          compactMode: false,
          showAvatars: true,
          animationsEnabled: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['attendance', 'leaves', 'projects', 'announcements'],
          refreshInterval: 300,
          showQuickActions: true,
          defaultView: 'overview',
          compactMode: false,
          showWelcomeMessage: true,
        },
      });
    }
  };

  const loadMemberProfile = async () => {
    const companyId = user?.companyId || user?.company?.id;
    if (!user?.id || !companyId) return;
    
    try {
      console.log('Loading member profile for userId:', user.id, 'companyId:', companyId);
      const response = await settingsApi.getMemberProfile(companyId, user.id);
      console.log('Member profile response:', response);
      
      const profileData = response.data;
      const transformedProfile = {
        firstName: profileData.user?.firstName || user?.firstName || '',
        lastName: profileData.user?.lastName || user?.lastName || '',
        bio: profileData.bio || '',
        phoneNumber: profileData.phoneNumber || '',
        linkedinUrl: profileData.linkedinUrl || '',
        githubUrl: profileData.githubUrl || '',
        personalWebsite: profileData.personalWebsite || '',
        address: profileData.address || '',
        city: profileData.city || '',
        country: profileData.country || '',
        timezone: profileData.timezone || '',
        jobTitle: profileData.jobTitle || '',
        department: profileData.department?.name || '',
      };
      
      console.log('Transformed member profile:', transformedProfile);
      setMemberProfile(transformedProfile);
    } catch (error) {
      console.error('Failed to load member profile:', error);
      console.error('Error details:', error.response?.data);
      
      // Set default profile data
      setMemberProfile({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        bio: '',
        phoneNumber: '',
        linkedinUrl: '',
        githubUrl: '',
        personalWebsite: '',
        address: '',
        city: '',
        country: '',
        timezone: '',
        jobTitle: '',
        department: '',
      });
    }
  };

  const loadSecurityPolicy = async () => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId || !['ADMIN', 'HR'].includes(user.role)) return;
    try {
      console.log('Loading security policy for:', companyId);
      const response = await settingsApi.getSecurityPolicy(companyId);
      console.log('Security policy response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      const transformedPolicy = {
        passwordPolicy: (backendData.passwordPolicy as any) || {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: false,
        },
        sessionConfig: (backendData.sessionConfig as any) || {
          maxSessionDuration: 8 * 60 * 60, // 8 hours
          idleTimeout: 30 * 60, // 30 minutes
        },
        twoFactorConfig: (backendData.twoFactorConfig as any) || {},
        accessControls: (backendData.accessControls as any) || [],
        ipRestrictions: (backendData.ipRestrictions as any) || [],
      };
      
      console.log('Transformed security policy:', transformedPolicy);
      setSecurityPolicy(transformedPolicy);
    } catch (error) {
      console.error('Failed to load security policy:', error);
      console.error('Error details:', error.response?.data);
      
      // Only show error toast for real errors, not missing settings
      if (error.response?.status !== 404) {
        toast({
          title: 'Warning',
          description: 'Failed to load security policy. Using default values.',
          variant: 'destructive',
        });
      }
      
      // Set default security policy for admin/HR users
      if (['ADMIN', 'HR'].includes(user.role)) {
        setSecurityPolicy({
          passwordPolicy: {
            minLength: 8,
            requireUppercase: true,
            requireLowercase: true,
            requireNumbers: true,
            requireSpecialChars: false,
          },
          sessionConfig: {
            maxSessionDuration: 8 * 60 * 60, // 8 hours
            idleTimeout: 30 * 60, // 30 minutes
          },
        });
      }
    }
  };

  const loadNotificationConfig = async () => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId || !['ADMIN', 'HR'].includes(user.role)) return;
    try {
      console.log('Loading notification config for:', companyId);
      const response = await settingsApi.getNotificationConfig(companyId);
      console.log('Notification config response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      const transformedConfig = {
        emailEnabled: (backendData.emailConfig as any)?.enabled ?? true,
        pushEnabled: (backendData.pushConfig as any)?.enabled ?? true,
        smsEnabled: (backendData.smsConfig as any)?.enabled ?? false,
        digestFrequency: (backendData.digestConfig as any)?.frequency || 'daily',
        rules: (backendData.rules as any) || [],
        templates: (backendData.templates as any) || {},
        globalToggles: (backendData.globalToggles as any) || {},
      };
      
      console.log('Transformed notification config:', transformedConfig);
      setNotificationConfig(transformedConfig);
    } catch (error) {
      console.error('Failed to load notification config:', error);
      console.error('Error details:', error.response?.data);
      
      // Only show error toast for real errors, not missing settings
      if (error.response?.status !== 404) {
        toast({
          title: 'Warning',
          description: 'Failed to load notification config. Using default values.',
          variant: 'destructive',
        });
      }
      
      // Set default notification config for admin/HR users
      if (['ADMIN', 'HR'].includes(user.role)) {
        setNotificationConfig({
          emailEnabled: true,
          pushEnabled: true,
          smsEnabled: false,
          digestFrequency: 'daily',
        });
      }
    }
  };

  const loadRecentAuditLogs = async () => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId || !['ADMIN', 'HR'].includes(user.role)) return;
    try {
      console.log('Loading recent audit logs for:', companyId);
      const response = await settingsApi.getRecentAuditLogs(companyId);
      console.log('Audit logs response:', response);
      
      // The response might have logs in different structures
      const logs = response.data?.logs || response.data || [];
      setAuditLogs(Array.isArray(logs) ? logs : []);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
      console.error('Error details:', error.response?.data);
      
      // Only show error toast for real errors, not missing settings
      if (error.response?.status !== 404) {
        toast({
          title: 'Warning',
          description: 'Failed to load audit logs. Using empty list.',
          variant: 'destructive',
        });
      }
      
      setAuditLogs([]);
    }
  };

  // ==================== NEW COLLECTION FUNCTIONS ====================
  // These functions collect API responses without updating state

  const collectCompanySettings = async (companyId: string) => {
    try {
      console.log('Collecting company settings for:', companyId);
      const response = await settingsApi.getCompanySettings(companyId);
      console.log('Company settings response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      
      // Transform working hours from backend format (enabled) to frontend format (isWorkingDay)
      const transformedWorkingHours = {};
      if (backendData.workingHours) {
        Object.keys(backendData.workingHours).forEach(day => {
          const dayData = backendData.workingHours[day];
          transformedWorkingHours[day] = {
            start: dayData.start || '09:00',
            end: dayData.end || '17:00',
            isWorkingDay: dayData.enabled !== undefined ? dayData.enabled : dayData.isWorkingDay !== undefined ? dayData.isWorkingDay : true
          };
        });
      }
      
      const transformedSettings = {
        workingHours: Object.keys(transformedWorkingHours).length > 0 ? transformedWorkingHours : {
          monday: { start: '09:00', end: '17:00', isWorkingDay: true },
          tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
          friday: { start: '09:00', end: '17:00', isWorkingDay: true },
          saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
          sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
        },
        timezone: backendData.timezone || 'Asia/Kolkata',
        currency: backendData.currency || 'INR',
        dateFormat: backendData.dateFormat || 'DD/MM/YYYY',
        language: backendData.language || 'en',
        branding: {
          primaryColor: backendData.branding?.primaryColor || '#3b82f6',
          secondaryColor: backendData.branding?.secondaryColor || '#64748b',
          logoUrl: backendData.branding?.logo || '',
          companyName: backendData.branding?.companyName || '',
          tagline: backendData.branding?.tagline || '',
        },
        policies: {
          leaveApprovalRequired: backendData.policies?.leaveApprovalRequired ?? true,
          attendanceTrackingEnabled: backendData.policies?.attendanceTrackingEnabled ?? true,
          overtimeCalculationEnabled: backendData.policies?.overtimeCalculationEnabled ?? false,
          holidayCalendarEnabled: backendData.policies?.holidayCalendarEnabled ?? true,
          probationPeriodDays: backendData.policies?.probationPeriodDays || 90,
          projectManagementEnabled: backendData.policies?.projectManagementEnabled ?? true,
        },
        notifications: {
          emailNotificationsEnabled: backendData.notifications?.emailEnabled ?? true,
          smsNotificationsEnabled: backendData.notifications?.smsEnabled ?? false,
          pushNotificationsEnabled: backendData.notifications?.pushEnabled ?? true,
          digestFrequency: backendData.notifications?.digestFrequency || 'daily',
        },
      };
      
      console.log('Transformed company settings:', transformedSettings);
      return { success: true, data: transformedSettings };
    } catch (error) {
      console.error('Failed to collect company settings:', error);
      
      // Return default company settings for non-404 errors
      const defaultSettings = {
        workingHours: {
          monday: { start: '09:00', end: '17:00', isWorkingDay: true },
          tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
          thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
          friday: { start: '09:00', end: '17:00', isWorkingDay: true },
          saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
          sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
        },
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        dateFormat: 'DD/MM/YYYY',
        language: 'en',
        branding: {
          primaryColor: '#3b82f6',
          secondaryColor: '#64748b',
          logoUrl: '',
          companyName: '',
          tagline: '',
        },
        policies: {
          leaveApprovalRequired: true,
          attendanceTrackingEnabled: true,
          overtimeCalculationEnabled: false,
          holidayCalendarEnabled: true,
          probationPeriodDays: 90,
          projectManagementEnabled: true,
        },
        notifications: {
          emailNotificationsEnabled: true,
          smsNotificationsEnabled: false,
          pushNotificationsEnabled: true,
          digestFrequency: 'daily',
        },
      };
      
      return { success: true, data: defaultSettings, isDefault: true };
    }
  };

  const collectUserPreferences = async (userId: string) => {
    try {
      console.log('Collecting user preferences for:', userId);
      const response = await settingsApi.getUserPreferences(userId);
      console.log('User preferences response:', response);
      
      // Transform backend response to frontend format
      const backendData = response.data;
      
      // Handle dashboard widgets - if empty or missing, use defaults
      const dashboardWidgets = (backendData.dashboard as any)?.widgets;
      const defaultWidgets = ['attendance', 'leaves', 'projects', 'announcements'];
      const finalWidgets = Array.isArray(dashboardWidgets) && dashboardWidgets.length > 0 
        ? dashboardWidgets 
        : defaultWidgets;
      
      const transformedPreferences = {
        theme: (backendData.theme as any)?.mode || 'light',
        language: backendData.language || 'en',
        timezone: backendData.timezone || 'Asia/Kolkata',
        dateFormat: backendData.dateFormat || 'YYYY-MM-DD',
        notifications: {
          email: (backendData.notifications as any)?.email ?? true,
          push: (backendData.notifications as any)?.push ?? true,
          sms: (backendData.notifications as any)?.sms ?? false,
          leaveRequests: (backendData.notifications as any)?.leaveRequests ?? true,
          projectUpdates: (backendData.notifications as any)?.projectUpdates ?? true,
          attendanceReminders: (backendData.notifications as any)?.attendanceReminders ?? true,
          holidayNotifications: (backendData.notifications as any)?.holidayNotifications ?? true,
        },
        display: {
          compactMode: (backendData.dashboard as any)?.compactMode ?? false,
          showAvatars: true,
          animationsEnabled: true,
        },
        dashboard: {
          layout: (backendData.dashboard as any)?.layout || 'default',
          widgets: finalWidgets,
          refreshInterval: 300,
          showQuickActions: (backendData.dashboard as any)?.showQuickActions ?? true,
          defaultView: 'overview',
          compactMode: (backendData.dashboard as any)?.compactMode ?? false,
          showWelcomeMessage: (backendData.dashboard as any)?.showWelcomeMessage ?? true,
        },
      };
      
      console.log('Transformed preferences:', transformedPreferences);
      console.log('Dashboard widgets used:', finalWidgets);
      return { success: true, data: transformedPreferences };
    } catch (error) {
      console.error('Failed to collect user preferences:', error);
      
      // Return default preferences
      const defaultPreferences = {
        theme: 'light',
        language: 'en',
        timezone: 'Asia/Kolkata',
        dateFormat: 'YYYY-MM-DD',
        notifications: {
          email: true,
          push: true,
          sms: false,
          leaveRequests: true,
          projectUpdates: true,
          attendanceReminders: true,
          holidayNotifications: true,
        },
        display: {
          compactMode: false,
          showAvatars: true,
          animationsEnabled: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['attendance', 'leaves', 'projects', 'announcements'],
          refreshInterval: 300,
          showQuickActions: true,
          defaultView: 'overview',
          compactMode: false,
          showWelcomeMessage: true,
        },
      };
      
      return { success: true, data: defaultPreferences, isDefault: true };
    }
  };

  const collectMemberProfile = async (userId: string, companyId: string) => {
    try {
      console.log('Collecting member profile for userId:', userId, 'companyId:', companyId);
      const response = await settingsApi.getMemberProfile(companyId, userId);
      console.log('Member profile response:', response);
      
      const profileData = response.data;
      const transformedProfile = {
        firstName: profileData.user?.firstName || user?.firstName || '',
        lastName: profileData.user?.lastName || user?.lastName || '',
        bio: profileData.bio || '',
        phoneNumber: profileData.phoneNumber || '',
        linkedinUrl: profileData.linkedinUrl || '',
        githubUrl: profileData.githubUrl || '',
        personalWebsite: profileData.personalWebsite || '',
        address: profileData.address || '',
        city: profileData.city || '',
        country: profileData.country || '',
        timezone: profileData.timezone || '',
        jobTitle: profileData.jobTitle || '',
        department: profileData.department?.name || '',
      };
      
      console.log('Transformed member profile:', transformedProfile);
      return { success: true, data: transformedProfile };
    } catch (error) {
      console.error('Failed to collect member profile:', error);
      
      // Return default profile data
      const defaultProfile = {
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        bio: '',
        phoneNumber: '',
        linkedinUrl: '',
        githubUrl: '',
        personalWebsite: '',
        address: '',
        city: '',
        country: '',
        timezone: '',
        jobTitle: '',
        department: '',
      };
      
      return { success: true, data: defaultProfile, isDefault: true };
    }
  };

  const collectSecurityPolicy = async (companyId: string, userRole: string) => {
    if (!['ADMIN', 'HR'].includes(userRole)) {
      return { success: true, data: null };
    }
    
    try {
      console.log('Collecting security policy for:', companyId);
      const response = await settingsApi.getSecurityPolicy(companyId);
      console.log('Security policy response:', response);
      
      const backendData = response.data;
      const transformedPolicy = {
        passwordPolicy: (backendData.passwordPolicy as any) || {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: false,
        },
        sessionConfig: (backendData.sessionConfig as any) || {
          maxSessionDuration: 8 * 60 * 60,
          idleTimeout: 30 * 60,
        },
        twoFactorConfig: (backendData.twoFactorConfig as any) || {},
        accessControls: (backendData.accessControls as any) || [],
        ipRestrictions: (backendData.ipRestrictions as any) || [],
      };
      
      console.log('Transformed security policy:', transformedPolicy);
      return { success: true, data: transformedPolicy };
    } catch (error) {
      console.error('Failed to collect security policy:', error);
      
      const defaultPolicy = {
        passwordPolicy: {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: false,
        },
        sessionConfig: {
          maxSessionDuration: 8 * 60 * 60,
          idleTimeout: 30 * 60,
        },
      };
      
      return { success: true, data: defaultPolicy, isDefault: true };
    }
  };

  const collectNotificationConfig = async (companyId: string, userRole: string) => {
    if (!['ADMIN', 'HR'].includes(userRole)) {
      return { success: true, data: null };
    }
    
    try {
      console.log('Collecting notification config for:', companyId);
      const response = await settingsApi.getNotificationConfig(companyId);
      console.log('Notification config response:', response);
      
      const backendData = response.data;
      const transformedConfig = {
        emailEnabled: (backendData.emailConfig as any)?.enabled ?? true,
        pushEnabled: (backendData.pushConfig as any)?.enabled ?? true,
        smsEnabled: (backendData.smsConfig as any)?.enabled ?? false,
        digestFrequency: (backendData.digestConfig as any)?.frequency || 'daily',
        rules: (backendData.rules as any) || [],
        templates: (backendData.templates as any) || {},
        globalToggles: (backendData.globalToggles as any) || {},
      };
      
      console.log('Transformed notification config:', transformedConfig);
      return { success: true, data: transformedConfig };
    } catch (error) {
      console.error('Failed to collect notification config:', error);
      
      const defaultConfig = {
        emailEnabled: true,
        pushEnabled: true,
        smsEnabled: false,
        digestFrequency: 'daily',
      };
      
      return { success: true, data: defaultConfig, isDefault: true };
    }
  };

  const collectRecentAuditLogs = async (companyId: string, userRole: string) => {
    if (!['ADMIN', 'HR'].includes(userRole)) {
      return { success: true, data: [] };
    }
    
    try {
      console.log('Collecting recent audit logs for:', companyId);
      const response = await settingsApi.getRecentAuditLogs(companyId);
      console.log('Audit logs response:', response);
      
      const logs = response.data?.logs || response.data || [];
      return { success: true, data: Array.isArray(logs) ? logs : [] };
    } catch (error) {
      console.error('Failed to collect audit logs:', error);
      return { success: true, data: [], isDefault: true };
    }
  };

  const handleSaveCompanySettings = async (updatedSettings: any) => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId) return;
    
    setSaving(true);
    try {
      // Transform frontend format back to backend format
      const backendSettings = {
        timezone: updatedSettings.timezone,
        currency: updatedSettings.currency,
        dateFormat: updatedSettings.dateFormat,
        language: updatedSettings.language,
        workingHours: {},
        branding: {
          primaryColor: updatedSettings.branding?.primaryColor,
          secondaryColor: updatedSettings.branding?.secondaryColor,
          logo: updatedSettings.branding?.logoUrl,
          companyName: updatedSettings.branding?.companyName,
          tagline: updatedSettings.branding?.tagline,
        },
        policies: {
          leaveApprovalRequired: updatedSettings.policies?.leaveApprovalRequired,
          attendanceTrackingEnabled: updatedSettings.policies?.attendanceTrackingEnabled,
          overtimeCalculationEnabled: updatedSettings.policies?.overtimeCalculationEnabled,
          holidayCalendarEnabled: updatedSettings.policies?.holidayCalendarEnabled,
          probationPeriodDays: updatedSettings.policies?.probationPeriodDays,
          projectManagementEnabled: updatedSettings.policies?.projectManagementEnabled,
        },
        notifications: {
          emailEnabled: updatedSettings.notifications?.emailNotificationsEnabled,
          smsEnabled: updatedSettings.notifications?.smsNotificationsEnabled,
          pushEnabled: updatedSettings.notifications?.pushNotificationsEnabled,
          digestFrequency: updatedSettings.notifications?.digestFrequency,
        },
      };
      
      // Transform working hours from frontend format (isWorkingDay) to backend format (enabled)
      if (updatedSettings.workingHours) {
        Object.keys(updatedSettings.workingHours).forEach(day => {
          const dayData = updatedSettings.workingHours[day];
          backendSettings.workingHours[day] = {
            start: dayData.start,
            end: dayData.end,
            enabled: dayData.isWorkingDay,
          };
        });
      }
      
      console.log('Sending company settings to backend:', backendSettings);
      await settingsApi.updateCompanySettings(companyId, backendSettings);
      setCompanySettings(updatedSettings);
      toast({
        title: 'Settings Saved',
        description: 'Company settings have been updated successfully.',
      });
    } catch (error) {
      console.error('Failed to save company settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save company settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUserPreferences = async (updatedPreferences: any) => {
    if (!user?.id) return;
    
    setSaving(true);
    try {
      // Transform the preferences to match backend DTO structure exactly
      const transformedPreferences = {
        language: updatedPreferences.language || 'en',
        timezone: updatedPreferences.timezone || null,
        dateFormat: updatedPreferences.dateFormat || 'YYYY-MM-DD', // Use backend default format
        notifications: {
          email: updatedPreferences.notifications?.email ?? true,
          push: updatedPreferences.notifications?.push ?? true,
          sms: updatedPreferences.notifications?.sms ?? false,
          leaveRequests: updatedPreferences.notifications?.leaveRequests ?? true,
          projectUpdates: updatedPreferences.notifications?.projectUpdates ?? true,
          attendanceReminders: updatedPreferences.notifications?.attendanceReminders ?? true,
          holidayNotifications: updatedPreferences.notifications?.holidayNotifications ?? true,
        },
        dashboard: {
          layout: updatedPreferences.dashboard?.layout || 'default',
          widgets: updatedPreferences.dashboard?.widgets || ['attendance', 'leaves', 'projects', 'announcements'],
          compactMode: updatedPreferences.dashboard?.compactMode ?? false,
          showWelcomeMessage: updatedPreferences.dashboard?.showWelcomeMessage ?? true,
        },
        theme: {
          mode: updatedPreferences.theme === 'system' ? 'light' : (updatedPreferences.theme || 'light'),
          primaryColor: '#3B82F6',
          fontSize: 'medium',
          sidebarCollapsed: false,
        },
      };

      console.log('Sending preferences to backend:', transformedPreferences);
      console.log('User ID:', user.id);
      console.log('API endpoint will be: PUT /settings/preferences/' + user.id);
      
      await settingsApi.updateUserPreferences(user.id, transformedPreferences);
      setUserPreferences(updatedPreferences);
      toast({
        title: 'Preferences Saved',
        description: 'Your preferences have been updated successfully.',
      });
    } catch (error: any) {
      console.error('Failed to save user preferences:', error);
      console.error('Error response:', error.response?.data);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save preferences. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMemberProfile = async (updatedProfile: any) => {
    const companyId = user?.companyId || user?.company?.id;
    if (!user?.id || !companyId) return;
    
    setSaving(true);
    try {
      // Transform the profile data to match backend DTO structure
      const transformedProfile = {
        bio: updatedProfile.bio || null,
        phoneNumber: updatedProfile.phoneNumber || null,
        linkedinUrl: updatedProfile.linkedinUrl || null,
        githubUrl: updatedProfile.githubUrl || null,
        personalWebsite: updatedProfile.personalWebsite || null,
        address: updatedProfile.address || null,
        city: updatedProfile.city || null,
        country: updatedProfile.country || null,
        timezone: updatedProfile.timezone || null,
      };

      console.log('Sending member profile to backend:', transformedProfile);
      console.log('User ID:', user.id, 'Company ID:', companyId);
      
      await settingsApi.updateMemberProfile(companyId, user.id, transformedProfile);
      setMemberProfile(updatedProfile);
      toast({
        title: 'Profile Saved',
        description: 'Your profile has been updated successfully.',
      });
    } catch (error: any) {
      console.error('Failed to save member profile:', error);
      console.error('Error response:', error.response?.data);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <SettingsIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground">Loading settings...</p>
          </div>
        </div>
        
        <div className="animate-pulse space-y-6">
          <div className="h-12 bg-muted rounded-lg"></div>
          <div className="grid gap-6">
            <div className="h-64 bg-muted rounded-lg"></div>
            <div className="h-64 bg-muted rounded-lg"></div>
          </div>
        </div>
        
        {/* Show refresh button if loading takes too long */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4">
            If settings don't load, your session data may need to be refreshed.
          </p>
          <Button
            variant="outline"
            onClick={refreshUserData}
            className="gap-2"
          >
            <Activity className="w-4 h-4" />
            Refresh Session Data
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <SettingsIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground">Manage system configuration and preferences</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Refresh Session Button */}
          <Button
            variant="outline"
            onClick={refreshUserData}
            className="gap-2"
            disabled={loading}
          >
            <Activity className="w-4 h-4" />
            Refresh Session
          </Button>
        </div>
      </div>

      {/* Recent Changes Summary */}
      {auditLogs.length > 0 && (
        <Card className="border border-border/50 shadow-card">
          <CardHeader>
            <CardTitle className="font-heading flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Changes
            </CardTitle>
            <CardDescription>Latest configuration updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {auditLogs.slice(0, 3).map((log, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-xs">
                      {log.action?.replace('_', ' ')}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {log.entityType} updated by {log.user?.name}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug Information Panel - Temporarily Disabled */}
      {false && (
        <Card className="border border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-sm text-yellow-800">Debug Information</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-yellow-700">
            <div className="space-y-2">
              <div>
                <strong>User Preferences Loaded:</strong> {userPreferences ? 'Yes' : 'No'}
                {userPreferences && (
                  <pre className="mt-1 text-[10px] bg-yellow-100 p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(userPreferences, null, 2)}
                  </pre>
                )}
              </div>
              <div>
                <strong>Company Settings Loaded:</strong> {companySettings ? 'Yes' : 'No'}
                {companySettings && (
                  <pre className="mt-1 text-[10px] bg-yellow-100 p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(companySettings, null, 2)}
                  </pre>
                )}
              </div>
              <div>
                <strong>Member Profile Loaded:</strong> {memberProfile ? 'Yes' : 'No'}
              </div>
              <div>
                <strong>Loading State:</strong> {loading ? 'Loading...' : 'Loaded'}
              </div>
              <div>
                <strong>Saving State:</strong> {saving ? 'Saving...' : 'Ready'}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings Tabs */}
      <Tabs defaultValue="preferences" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 lg:w-auto">
          <TabsTrigger value="preferences" className="gap-2">
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">Preferences</span>
          </TabsTrigger>
          {['ADMIN', 'HR'].includes(user?.role || '') && (
            <>
              <TabsTrigger value="company" className="gap-2">
                <Building2 className="w-4 h-4" />
                <span className="hidden sm:inline">Company</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2">
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Security</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2">
                <Bell className="w-4 h-4" />
                <span className="hidden sm:inline">Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="audit" className="gap-2">
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Audit</span>
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* User Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          {console.log('Rendering UserPreferencesTab with:', { preferences: userPreferences, memberProfile })}
          <UserPreferencesTab 
            preferences={userPreferences}
            memberProfile={memberProfile}
            onSave={handleSaveUserPreferences}
            onSaveProfile={handleSaveMemberProfile}
            loading={saving}
          />
        </TabsContent>

        {/* Company Settings Tab */}
        {['ADMIN', 'HR'].includes(user?.role || '') && (
          <TabsContent value="company" className="space-y-6">
            {console.log('Rendering CompanySettingsTab with:', { settings: companySettings })}
            <CompanySettingsTab 
              settings={companySettings}
              onSave={handleSaveCompanySettings}
              loading={saving}
            />
          </TabsContent>
        )}

        {/* Security Settings Tab */}
        {['ADMIN', 'HR'].includes(user?.role || '') && (
          <TabsContent value="security" className="space-y-6">
            <SecuritySettingsTab 
              policy={securityPolicy}
              onSave={(policy) => {/* TODO: Implement */}}
              loading={saving}
            />
          </TabsContent>
        )}

        {/* Notification Settings Tab */}
        {['ADMIN', 'HR'].includes(user?.role || '') && (
          <TabsContent value="notifications" className="space-y-6">
            <NotificationSettingsTab 
              config={notificationConfig}
              onSave={(config) => {/* TODO: Implement */}}
              loading={saving}
            />
          </TabsContent>
        )}

        {/* Audit Log Tab */}
        {['ADMIN', 'HR'].includes(user?.role || '') && (
          <TabsContent value="audit" className="space-y-6">
            <AuditLogTab 
              logs={auditLogs}
              onRefresh={loadRecentAuditLogs}
              loading={loading}
            />
          </TabsContent>
        )}
      </Tabs>
    </motion.div>
  );
}

// User Preferences Tab Component
function UserPreferencesTab({ preferences, memberProfile, onSave, onSaveProfile, loading }: any) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [localPreferences, setLocalPreferences] = useState({
    theme: 'light',
    language: 'en',
    timezone: 'Asia/Kolkata',
    dateFormat: 'YYYY-MM-DD',
    notifications: {
      email: true,
      push: true,
      sms: false,
      leaveRequests: true,
      projectUpdates: true,
      attendanceReminders: true,
      holidayNotifications: true,
    },
    display: {
      compactMode: false,
      showAvatars: true,
      animationsEnabled: true,
    },
    dashboard: {
      layout: 'default',
      widgets: ['attendance', 'leaves', 'projects', 'announcements'],
      refreshInterval: 300,
      showQuickActions: true,
      defaultView: 'overview',
      compactMode: false,
      showWelcomeMessage: true,
    },
  });

  const [localProfile, setLocalProfile] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    bio: '',
    phoneNumber: '',
    linkedinUrl: '',
    githubUrl: '',
    personalWebsite: '',
    address: '',
    city: '',
    country: '',
    timezone: '',
  });

  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Single useEffect to update local preferences when preferences prop changes
  useEffect(() => {
    if (preferences) {
      console.log('Updating localPreferences with:', preferences);
      setLocalPreferences(prev => ({
        ...prev,
        ...preferences,
        notifications: { ...prev.notifications, ...(preferences.notifications || {}) },
        display: { ...prev.display, ...(preferences.display || {}) },
        dashboard: { ...prev.dashboard, ...(preferences.dashboard || {}) },
      }));
    }
  }, [preferences]);

  // Single useEffect to update local profile when memberProfile prop changes
  useEffect(() => {
    if (memberProfile) {
      console.log('Updating localProfile with:', memberProfile);
      setLocalProfile(prev => ({
        ...prev,
        ...memberProfile,
      }));
    }
  }, [memberProfile]);

  const handleSave = () => {
    console.log('Saving preferences:', localPreferences);
    onSave(localPreferences);
  };

  const handleSaveProfile = () => {
    console.log('Saving profile:', localProfile);
    onSaveProfile(localProfile);
  };

  const handleResetPreferences = async () => {
    try {
      // Reset to default preferences (excluding profile data)
      const defaultPreferences = {
        theme: 'light', // Changed from 'system' to 'light'
        language: 'en',
        timezone: 'Asia/Kolkata',
        dateFormat: 'YYYY-MM-DD', // Use backend default format
        notifications: {
          email: true,
          push: true,
          sms: false,
          leaveRequests: true,
          projectUpdates: true,
          attendanceReminders: true,
          holidayNotifications: true,
        },
        display: {
          compactMode: false,
          showAvatars: true,
          animationsEnabled: true,
        },
        dashboard: {
          layout: 'default',
          widgets: ['attendance', 'leaves', 'projects', 'announcements'],
          refreshInterval: 300,
          showQuickActions: true,
          defaultView: 'overview',
          compactMode: false,
          showWelcomeMessage: true,
        },
        // Note: Profile data is NOT included here as it's managed separately
      };
      
      setLocalPreferences(defaultPreferences);
      await onSave(defaultPreferences);
      setShowResetConfirm(false);
      
      toast({
        title: 'Preferences Reset',
        description: 'Your preferences have been reset to default values. Profile data remains unchanged.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to reset preferences. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="grid gap-6">
      {/* Personal Profile */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Personal Profile
          </CardTitle>
          <CardDescription>Update your personal information and profile details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>First Name</Label>
              <Input
                value={localProfile?.firstName || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    firstName: e.target.value
                  })
                }
                placeholder="Your first name"
              />
            </div>
            <div className="space-y-2">
              <Label>Last Name</Label>
              <Input
                value={localProfile?.lastName || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    lastName: e.target.value
                  })
                }
                placeholder="Your last name"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Bio</Label>
            <Textarea
              value={localProfile?.bio || ''}
              onChange={(e) =>
                setLocalProfile({
                  ...localProfile,
                  bio: e.target.value
                })
              }
              placeholder="Tell us about yourself..."
              rows={3}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                value={localProfile?.phoneNumber || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    phoneNumber: e.target.value
                  })
                }
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div className="space-y-2">
              <Label>LinkedIn URL</Label>
              <Input
                value={localProfile?.linkedinUrl || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    linkedinUrl: e.target.value
                  })
                }
                placeholder="https://linkedin.com/in/username"
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>GitHub URL</Label>
              <Input
                value={localProfile?.githubUrl || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    githubUrl: e.target.value
                  })
                }
                placeholder="https://github.com/username"
              />
            </div>
            <div className="space-y-2">
              <Label>Personal Website</Label>
              <Input
                value={localProfile?.personalWebsite || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    personalWebsite: e.target.value
                  })
                }
                placeholder="https://yourwebsite.com"
              />
            </div>
          </div>
          
          {/* Address Information */}
          <div className="space-y-2">
            <Label>Address</Label>
            <Textarea
              value={localProfile?.address || ''}
              onChange={(e) =>
                setLocalProfile({
                  ...localProfile,
                  address: e.target.value
                })
              }
              placeholder="Your full address..."
              rows={2}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>City</Label>
              <Input
                value={localProfile?.city || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    city: e.target.value
                  })
                }
                placeholder="Your city"
              />
            </div>
            <div className="space-y-2">
              <Label>Country</Label>
              <Input
                value={localProfile?.country || ''}
                onChange={(e) =>
                  setLocalProfile({
                    ...localProfile,
                    country: e.target.value
                  })
                }
                placeholder="Your country"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <Palette className="w-5 h-5 text-primary" />
            Appearance
          </CardTitle>
          <CardDescription>Customize how GatiGrid looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select
              value={localPreferences.theme}
              onValueChange={(value) => setLocalPreferences({ ...localPreferences, theme: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <span className="flex items-center gap-2"><Sun className="w-4 h-4" /> Light</span>
                </SelectItem>
                <SelectItem value="dark">
                  <span className="flex items-center gap-2"><Moon className="w-4 h-4" /> Dark</span>
                </SelectItem>
                <SelectItem value="system">
                  <span className="flex items-center gap-2"><SettingsIcon className="w-4 h-4" /> System</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Compact Mode</p>
              <p className="text-xs text-muted-foreground">Reduce spacing in tables and lists</p>
            </div>
            <Switch
              checked={localPreferences.display?.compactMode || false}
              onCheckedChange={(checked) =>
                setLocalPreferences({ 
                  ...localPreferences, 
                  display: { ...localPreferences.display, compactMode: checked } 
                })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Show Avatars</p>
              <p className="text-xs text-muted-foreground">Display profile pictures in lists</p>
            </div>
            <Switch
              checked={localPreferences.display?.showAvatars || false}
              onCheckedChange={(checked) =>
                setLocalPreferences({ 
                  ...localPreferences, 
                  display: { ...localPreferences.display, showAvatars: checked } 
                })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Animations</p>
              <p className="text-xs text-muted-foreground">Enable smooth transitions</p>
            </div>
            <Switch
              checked={localPreferences.display?.animationsEnabled || false}
              onCheckedChange={(checked) =>
                setLocalPreferences({ 
                  ...localPreferences, 
                  display: { ...localPreferences.display, animationsEnabled: checked } 
                })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notifications
          </CardTitle>
          <CardDescription>Manage your notification preferences</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Email Notifications</p>
                <p className="text-xs text-muted-foreground">Receive updates via email</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.email || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, email: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Push Notifications</p>
                <p className="text-xs text-muted-foreground">Browser push alerts</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.push || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, push: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">SMS Notifications</p>
                <p className="text-xs text-muted-foreground">Text message alerts</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.sms || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, sms: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Leave Requests</p>
                <p className="text-xs text-muted-foreground">Updates on leave requests</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.leaveRequests || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, leaveRequests: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Project Updates</p>
                <p className="text-xs text-muted-foreground">Project status changes</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.projectUpdates || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, projectUpdates: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Attendance Reminders</p>
                <p className="text-xs text-muted-foreground">Clock-in/out reminders</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.attendanceReminders || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, attendanceReminders: checked } 
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Holiday Notifications</p>
                <p className="text-xs text-muted-foreground">Upcoming holiday reminders</p>
              </div>
              <Switch
                checked={localPreferences.notifications?.holidayNotifications || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({ 
                    ...localPreferences, 
                    notifications: { ...localPreferences.notifications, holidayNotifications: checked } 
                  })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save and Reset Actions */}
      <div className="flex justify-between items-center">
        <Button 
          variant="outline"
          onClick={() => setShowResetConfirm(true)}
          className="gap-2 text-destructive hover:text-destructive"
        >
          <XCircle className="w-4 h-4" />
          Reset to Defaults
        </Button>
        
        <div className="flex gap-2">
          <Button 
            onClick={handleSaveProfile} 
            variant="outline"
            className="gap-2"
            disabled={loading}
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : 'Save Profile'}
          </Button>
          
          <Button 
            onClick={handleSave} 
            className="gap-2"
            disabled={loading}
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                Reset Preferences
              </CardTitle>
              <CardDescription>
                Are you sure you want to reset all preferences to their default values? This action cannot be undone.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowResetConfirm(false)}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleResetPreferences}
                disabled={loading}
              >
                {loading ? 'Resetting...' : 'Reset'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// Company Settings Tab Component
function CompanySettingsTab({ settings, onSave, loading }: any) {
  const { toast } = useToast();
  const [localSettings, setLocalSettings] = useState(settings || {
    workingHours: {
      monday: { start: '09:00', end: '17:00', isWorkingDay: true },
      tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
      wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
      thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
      friday: { start: '09:00', end: '17:00', isWorkingDay: true },
      saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
      sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
    },
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    language: 'en',
    branding: {
      primaryColor: '#3b82f6',
      secondaryColor: '#64748b',
      logoUrl: '',
      companyName: '',
      tagline: '',
    },
    policies: {
      leaveApprovalRequired: true,
      attendanceTrackingEnabled: true,
      overtimeCalculationEnabled: false,
      holidayCalendarEnabled: true,
      probationPeriodDays: 90,
    },
    notifications: {
      emailNotificationsEnabled: true,
      smsNotificationsEnabled: false,
      pushNotificationsEnabled: true,
      digestFrequency: 'daily',
    },
  });

  useEffect(() => {
    if (settings) {
      console.log('Updating localSettings with:', settings);
      setLocalSettings(prev => ({
        ...prev,
        ...settings,
        workingHours: { ...prev.workingHours, ...(settings.workingHours || {}) },
        branding: { ...prev.branding, ...(settings.branding || {}) },
        policies: { ...prev.policies, ...(settings.policies || {}) },
        notifications: { ...prev.notifications, ...(settings.notifications || {}) },
      }));
    }
  }, [settings]);

  const handleSave = () => {
    console.log('Saving company settings:', localSettings);
    // Validate working hours
    const workingDays = Object.values(localSettings.workingHours).filter((day: any) => day.isWorkingDay);
    if (workingDays.length === 0) {
      toast({
        title: 'Validation Error',
        description: 'At least one working day must be configured.',
        variant: 'destructive',
      });
      return;
    }

    // Validate working hours times
    for (const [dayName, day] of Object.entries(localSettings.workingHours)) {
      if ((day as any).isWorkingDay) {
        const start = new Date(`2000-01-01T${(day as any).start}:00`);
        const end = new Date(`2000-01-01T${(day as any).end}:00`);
        if (start >= end) {
          toast({
            title: 'Validation Error',
            description: `Invalid working hours for ${dayName}. End time must be after start time.`,
            variant: 'destructive',
          });
          return;
        }
      }
    }

    onSave(localSettings);
  };

  const resetWorkingHours = () => {
    setLocalSettings({
      ...localSettings,
      workingHours: {
        monday: { start: '09:00', end: '17:00', isWorkingDay: true },
        tuesday: { start: '09:00', end: '17:00', isWorkingDay: true },
        wednesday: { start: '09:00', end: '17:00', isWorkingDay: true },
        thursday: { start: '09:00', end: '17:00', isWorkingDay: true },
        friday: { start: '09:00', end: '17:00', isWorkingDay: true },
        saturday: { start: '09:00', end: '13:00', isWorkingDay: false },
        sunday: { start: '09:00', end: '17:00', isWorkingDay: false },
      }
    });
    toast({
      title: 'Working Hours Reset',
      description: 'Working hours have been reset to default values.',
    });
  };

  const calculateWeeklyHours = () => {
    let totalMinutes = 0;
    Object.values(localSettings.workingHours).forEach((day: any) => {
      if (day.isWorkingDay) {
        const start = new Date(`2000-01-01T${day.start}:00`);
        const end = new Date(`2000-01-01T${day.end}:00`);
        const diffMs = end.getTime() - start.getTime();
        totalMinutes += diffMs / (1000 * 60);
      }
    });
    return (totalMinutes / 60).toFixed(1);
  };

  const days = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' },
  ];

  return (
    <div className="space-y-6">
      {/* Working Hours */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-heading flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Working Hours
            </CardTitle>
            <CardDescription>Configure company working hours and days</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {calculateWeeklyHours()}h/week
            </Badge>
            <Button variant="outline" size="sm" onClick={resetWorkingHours}>
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {days.map(({ key, label }) => (
            <div key={key} className="flex items-center gap-4 p-3 rounded-lg border border-border/30">
              <div className="w-24">
                <Label className="font-medium">{label}</Label>
              </div>
              <Switch
                checked={localSettings.workingHours?.[key]?.isWorkingDay || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    workingHours: {
                      ...localSettings.workingHours,
                      [key]: { ...localSettings.workingHours[key], isWorkingDay: checked }
                    }
                  })
                }
              />
              {localSettings.workingHours?.[key]?.isWorkingDay ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={localSettings.workingHours[key]?.start || '09:00'}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        workingHours: {
                          ...localSettings.workingHours,
                          [key]: { ...localSettings.workingHours[key], start: e.target.value }
                        }
                      })
                    }
                    className="w-32"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={localSettings.workingHours[key]?.end || '17:00'}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        workingHours: {
                          ...localSettings.workingHours,
                          [key]: { ...localSettings.workingHours[key], end: e.target.value }
                        }
                      })
                    }
                    className="w-32"
                  />
                  <Badge variant="secondary" className="text-xs ml-2">
                    {(() => {
                      const start = new Date(`2000-01-01T${localSettings.workingHours[key]?.start || '09:00'}:00`);
                      const end = new Date(`2000-01-01T${localSettings.workingHours[key]?.end || '17:00'}:00`);
                      const diffMs = end.getTime() - start.getTime();
                      const hours = diffMs / (1000 * 60 * 60);
                      return `${hours.toFixed(1)}h`;
                    })()}
                  </Badge>
                </div>
              ) : (
                <span className="text-muted-foreground text-sm">Non-working day</span>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Policy Defaults */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Policy Defaults
          </CardTitle>
          <CardDescription>Configure default company policies and workflows</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Leave Approval Required</p>
                <p className="text-xs text-muted-foreground">Require manager approval for leave requests</p>
              </div>
              <Switch
                checked={localSettings.policies?.leaveApprovalRequired || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    policies: { ...localSettings.policies, leaveApprovalRequired: checked }
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Attendance Tracking</p>
                <p className="text-xs text-muted-foreground">Enable automatic attendance tracking</p>
              </div>
              <Switch
                checked={localSettings.policies?.attendanceTrackingEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    policies: { ...localSettings.policies, attendanceTrackingEnabled: checked }
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Overtime Calculation</p>
                <p className="text-xs text-muted-foreground">Automatically calculate overtime hours</p>
              </div>
              <Switch
                checked={localSettings.policies?.overtimeCalculationEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    policies: { ...localSettings.policies, overtimeCalculationEnabled: checked }
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Holiday Calendar</p>
                <p className="text-xs text-muted-foreground">Enable company holiday calendar</p>
              </div>
              <Switch
                checked={localSettings.policies?.holidayCalendarEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    policies: { ...localSettings.policies, holidayCalendarEnabled: checked }
                  })
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Probation Period (Days)</Label>
            <Input
              type="number"
              min={0}
              max={365}
              value={localSettings.policies?.probationPeriodDays || 90}
              onChange={(e) =>
                setLocalSettings({
                  ...localSettings,
                  policies: { ...localSettings.policies, probationPeriodDays: parseInt(e.target.value) || 90 }
                })
              }
              className="w-32"
            />
            <p className="text-xs text-muted-foreground">
              Default probation period for new employees
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Notification Defaults */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notification Defaults
          </CardTitle>
          <CardDescription>Configure default notification settings for new users</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Email Notifications</p>
                <p className="text-xs text-muted-foreground">Enable email notifications by default</p>
              </div>
              <Switch
                checked={localSettings.notifications?.emailNotificationsEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    notifications: { ...localSettings.notifications, emailNotificationsEnabled: checked }
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">SMS Notifications</p>
                <p className="text-xs text-muted-foreground">Enable SMS notifications by default</p>
              </div>
              <Switch
                checked={localSettings.notifications?.smsNotificationsEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    notifications: { ...localSettings.notifications, smsNotificationsEnabled: checked }
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Push Notifications</p>
                <p className="text-xs text-muted-foreground">Enable browser push notifications</p>
              </div>
              <Switch
                checked={localSettings.notifications?.pushNotificationsEnabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    notifications: { ...localSettings.notifications, pushNotificationsEnabled: checked }
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Digest Frequency</Label>
              <Select
                value={localSettings.notifications?.digestFrequency}
                onValueChange={(value) =>
                  setLocalSettings({
                    ...localSettings,
                    notifications: { ...localSettings.notifications, digestFrequency: value }
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate</SelectItem>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSave} 
          className="gap-2"
          disabled={loading}
        >
          <Save className="w-4 h-4" />
          {loading ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}

// Security Settings Tab Component
function SecuritySettingsTab({ policy, onSave, loading }: any) {
  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            Security Policy
          </CardTitle>
          <CardDescription>Configure security settings and policies</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Security settings configuration coming soon</p>
            <p className="text-sm text-muted-foreground mt-2">
              This will include password policies, session management, and access controls
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Notification Settings Tab Component
function NotificationSettingsTab({ config, onSave, loading }: any) {
  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="font-heading flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notification Configuration
          </CardTitle>
          <CardDescription>Manage notification rules and templates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Notification configuration coming soon</p>
            <p className="text-sm text-muted-foreground mt-2">
              This will include notification rules, templates, and delivery settings
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Audit Log Tab Component
function AuditLogTab({ logs, onRefresh, loading }: any) {
  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-heading flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Audit Logs
            </CardTitle>
            <CardDescription>Track configuration changes and system activities</CardDescription>
          </div>
          <Button variant="outline" onClick={onRefresh} disabled={loading}>
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {logs && logs.length > 0 ? (
            <div className="space-y-4">
              {logs.map((log: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-4 border border-border/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-xs">
                      {log.action?.replace('_', ' ')}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium">{log.entityType} updated</p>
                      <p className="text-xs text-muted-foreground">by {log.user?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.timestamp).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No audit logs available</p>
              <p className="text-sm text-muted-foreground mt-2">
                Configuration changes will appear here
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
