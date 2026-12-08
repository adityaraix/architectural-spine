import axios from 'axios';
import type { ApiResponse } from '@/types/hrms';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 second timeout for all requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

// Helper function to extract data from API response
export function extractData<T>(response: { data: ApiResponse<T> }): T {
  return response.data.data;
}

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),
  
  refresh: (refreshToken: string) =>
    apiClient.post('/auth/refresh', { refreshToken }),
  
  logout: (refreshToken?: string) => 
    apiClient.post('/auth/logout', { refreshToken }),
  
  me: () => apiClient.get('/auth/me'),
  
  updateProfile: (data: { firstName?: string; lastName?: string }) =>
    apiClient.put('/auth/profile', data),
  
  forgotPassword: (email: string) =>
    apiClient.post('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, newPassword: string) =>
    apiClient.post('/auth/reset-password', { token, newPassword }),
  
  verifyEmail: (token: string) =>
    apiClient.post('/auth/verify-email', { token }),
  
  resendVerification: (email: string) =>
    apiClient.post('/auth/resend-verification', { email }),
};

// Company API
export const companyApi = {
  register: (data: {
    email: string;
    password: string;
    companyName: string;
    emailDomain: string;
  }) => apiClient.post('/companies/register', data),

  getProfile: () => apiClient.get('/companies/profile'),
  
  updateProfile: (data: any) => apiClient.put('/companies/profile', data),
  
  getOnboardingStatus: () => apiClient.get('/companies/onboarding-status'),
  
  completeOnboarding: () => apiClient.post('/companies/complete-onboarding'),
};

export const departmentApi = {
  getAll: () => apiClient.get('/departments'),
  
  create: (data: {
    name: string;
    description?: string;
    headId?: string;
  }) => apiClient.post('/departments', data),
  
  update: (id: string, data: any) => apiClient.put(`/departments/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/departments/${id}`),
  
  getPotentialHeads: () => apiClient.get('/departments/potential-heads'),
};

// Invite API
export const inviteApi = {
  getAll: () => apiClient.get('/invites'),
  
  create: (data: {
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    jobTitle?: string;
    departmentId?: string;
    managerMemberId?: string;
  }) => apiClient.post('/invites', data),
  
  resend: (id: string) => apiClient.post(`/invites/${id}/resend`),
  
  cancel: (id: string) => apiClient.delete(`/invites/${id}`),
  
  getDetails: (token: string) => apiClient.get(`/invites/details/${token}`),
  
  accept: (token: string) => apiClient.post(`/invites/accept/${token}`),
};

// Attendance API
export const attendanceApi = {
  // Enhanced session-based methods
  startSession: (sessionType: 'WORK' | 'BREAK' | 'LUNCH' = 'WORK', notes?: string) =>
    apiClient.post('/attendance/start-session', { sessionType, notes }),
  
  endSession: (notes?: string) =>
    apiClient.post('/attendance/end-session', { notes }),
  
  getCurrentStatus: () =>
    apiClient.get('/attendance/current-status'),

  // Quick actions
  startWork: (notes?: string) =>
    apiClient.post('/attendance/start-session', { sessionType: 'WORK', notes }),
  
  startBreak: (notes?: string) =>
    apiClient.post('/attendance/start-session', { sessionType: 'BREAK', notes }),
  
  startLunch: (notes?: string) =>
    apiClient.post('/attendance/start-session', { sessionType: 'LUNCH', notes }),

  // Legacy compatibility (maps to new system)
  checkIn: () => apiClient.post('/attendance/check-in'),
  
  checkOut: () => apiClient.post('/attendance/check-out'),
  
  getMyAttendance: (month?: number, year?: number) =>
    apiClient.get('/attendance/my', { params: { month, year } }),
  
  getTeamAttendance: (date?: string) =>
    apiClient.get('/attendance/team', { params: { date } }),
  
  getAllAttendance: (params?: { date?: string; userId?: string }) =>
    apiClient.get('/attendance', { params }),

  getEmployeesOnLeave: (date?: string) =>
    apiClient.get('/attendance/on-leave', { params: { date } }),

  markAllHolidays: () =>
    apiClient.post('/attendance/mark-all-holidays'),
};

// Leave API
export const leaveApi = {
  // Leave Types
  getLeaveTypes: () => apiClient.get('/leaves/types'),
  
  createLeaveType: (data: {
    name: string;
    code: string;
    paid: boolean;
    description?: string;
    colorCode?: string;
  }) => apiClient.post('/leaves/types', data),

  updateLeaveType: (id: string, data: {
    name?: string;
    code?: string;
    paid?: boolean;
    description?: string;
    colorCode?: string;
  }) => apiClient.patch(`/leaves/types/${id}`, data),

  // Leave Policies
  getLeavePolicies: () => apiClient.get('/leaves/policies'),
  
  createLeavePolicy: (data: {
    leaveTypeId: string;
    monthlyQuota: number;
    yearlyQuota: number;
    carryForward: boolean;
    carryForwardMax: number;
    minDays?: number;
    maxDays?: number;
    allowProbation?: boolean;
    advanceNoticeDays?: number;
    requiresApproval?: boolean;
    effectiveFrom: string;
    effectiveTo?: string;
  }) => apiClient.post('/leaves/policies', data),

  updateLeavePolicy: (id: string, data: {
    monthlyQuota?: number;
    yearlyQuota?: number;
    carryForward?: boolean;
    carryForwardMax?: number;
    minDays?: number;
    maxDays?: number;
    allowProbation?: boolean;
    advanceNoticeDays?: number;
    requiresApproval?: boolean;
    effectiveFrom?: string;
    effectiveTo?: string;
  }) => apiClient.patch(`/leaves/policies/${id}`, data),

  // Leave Balances
  getMyBalances: (year?: number) => 
    apiClient.get('/leaves/balances', { params: { year } }),

  // Leave Requests
  applyLeave: (data: {
    leaveTypeId: string;
    fromDate: string;
    toDate: string;
    halfDayType?: 'NONE' | 'FIRST_HALF' | 'SECOND_HALF';
    reason?: string;
    attachmentUrl?: string;
  }) => apiClient.post('/leaves/request', data),
  
  getMyLeaves: () => apiClient.get('/leaves/my'),
  
  cancelLeave: (id: string) => apiClient.patch(`/leaves/${id}/cancel`),

  // Approvals
  getPendingApprovals: () => apiClient.get('/leaves/pending'),
  
  approveLeave: (id: string, note?: string) =>
    apiClient.patch(`/leaves/${id}/approve`, { note }),
  
  rejectLeave: (id: string, note?: string) =>
    apiClient.patch(`/leaves/${id}/reject`, { note }),

  // Audit Trail
  getAuditTrail: (id: string) => apiClient.get(`/leaves/${id}/audit`),

  // Accrual Management
  processAccrual: (month: number, year: number) =>
    apiClient.post('/leaves/accrual/process', { month, year }),

  // Holiday Integration
  calculateLeaveDays: (fromDate: string, toDate: string) =>
    apiClient.get('/leaves/calculate-days', { params: { fromDate, toDate } }),

  getHolidaysInRange: (fromDate: string, toDate: string) =>
    apiClient.get('/leaves/holidays', { params: { fromDate, toDate } }),

  // Team Leave Management (Manager/HR/Admin)
  getTeamLeaves: (params?: {
    status?: string;
    leaveTypeId?: string;
    fromDate?: string;
    toDate?: string;
  }) => apiClient.get('/leaves/team', { params }),

  getTeamLeaveCalendar: (month: number, year: number) =>
    apiClient.get('/leaves/team/calendar', { params: { month, year } }),

  // Company-wide Leave Management (HR/Admin)
  getCompanyLeaves: (params?: {
    employeeId?: string;
    departmentId?: string;
    status?: string;
    leaveTypeId?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }) => apiClient.get('/leaves/company', { params }),

  // Carry Forward (Admin)
  executeCarryForward: (fromYear: number) =>
    apiClient.post('/leaves/carry-forward', { fromYear }),

  // Carry Forward Settings (HR/Admin)
  getCarryForwardSettings: () =>
    apiClient.get('/leaves/carry-forward/settings'),

  saveCarryForwardSettings: (executionDate: string) =>
    apiClient.post('/leaves/carry-forward/settings', { executionDate }),

  // Balance Initialization (HR/Admin)
  initializeEmployeeBalances: (memberId: string) =>
    apiClient.post(`/leaves/balances/initialize/${memberId}`),

  initializeAllEmployeeBalances: () =>
    apiClient.post('/leaves/balances/initialize-all'),

  // Reports & Export (HR/Admin)
  exportLeaveReport: (params?: {
    search?: string;
    department?: string;
    status?: string;
    leaveType?: string;
    fromDate?: string;
    toDate?: string;
  }) => apiClient.get('/leaves/export', { params, responseType: 'blob' }),
};

// Holiday API
export const holidayApi = {
  getAll: () => apiClient.get('/company-holidays'),
  
  create: (data: { name: string; date: string }) =>
    apiClient.post('/company-holidays', data),
  
  update: (id: string, data: { name: string; date: string }) =>
    apiClient.put(`/company-holidays/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/company-holidays/${id}`),

  // Bulk import methods
  get2026Holidays: () => apiClient.get('/company-holidays/2026-holidays'),
  
  // New flexible methods
  getHolidaysForYear: (year: number) => apiClient.get(`/company-holidays/holidays/${year}`),
  
  getAvailableYears: () => apiClient.get('/company-holidays/available-years'),
  
  bulkImport: (holidays: { name: string; date: string }[]) =>
    apiClient.post('/company-holidays/bulk-import', { holidays }),

  // CSV Import methods
  importCSV: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/company-holidays/csv-import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  downloadSampleCSV: () => 
    apiClient.get('/company-holidays/sample-csv', { 
      responseType: 'blob' 
    }),
};

// Project Management API
export const projectApi = {
  // Manager/Admin endpoints
  create: (data: {
    title: string;
    description?: string;
    projectManagerId: string;
    deadline: string;
    teamSize: number;
  }) => apiClient.post('/project-management/project', data),
  
  getAll: () => apiClient.get('/project-management/project'),
  
  getById: (id: string) => apiClient.get(`/project-management/project/${id}`),
  
  update: (id: string, data: {
    title?: string;
    description?: string;
    deadline?: string;
    projectManagerId?: string;
    teamSize?: number;
    status?: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  }) => apiClient.patch(`/project-management/project/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/project-management/project/${id}`),
  
  assignMembers: (id: string, members: string[]) =>
    apiClient.patch(`/project-management/project/${id}/assign`, { members }),
  
  removeMember: (id: string, memberId: string) =>
    apiClient.patch(`/project-management/project/${id}/remove`, { id: memberId }),
  
  // Project Manager endpoints
  getPMProjects: () => apiClient.get('/project-management/pm'),
  
  getPMProjectById: (id: string) => apiClient.get(`/project-management/pm/${id}`),
  
  submitPMResponse: (id: string, data: { message: string; date?: string }) =>
    apiClient.post(`/project-management/pm/${id}/respond`, data),
  
  // Employee endpoints
  getEmployeeProjects: () => apiClient.get('/project-management/employee'),
  
  getEmployeeProjectById: (id: string) => apiClient.get(`/project-management/employee/${id}`),
  
  submitEmployeeResponse: (id: string, data: { message: string; date?: string }) =>
    apiClient.post(`/project-management/employee/${id}/respond`, data),
  
  // Shared endpoints
  getMemberResponses: (projectId: string, memberId: string) =>
    apiClient.get(`/project-management/project/${projectId}/member/${memberId}/responses`),
};

// Ticket API
export const ticketApi = {
  // Core ticket operations
  create: (data: {
    title: string;
    description: string;
    category: 'IT_SUPPORT' | 'HR_QUERY' | 'FACILITIES' | 'PAYROLL' | 'BENEFITS' | 'EQUIPMENT' | 'ACCESS_REQUEST' | 'OTHER';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    tags?: string[];
    dueDate?: string;
  }) => apiClient.post('/tickets', data),
  
  getAll: (params?: {
    search?: string;
    status?: string;
    category?: string;
    priority?: string;
    assignedToId?: string;
    createdById?: string;
    tags?: string[];
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => apiClient.get('/tickets', { params }),
  
  getById: (id: string) => apiClient.get(`/tickets/${id}`),
  
  update: (id: string, data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    category?: string;
    tags?: string[];
    dueDate?: string;
    assignedToId?: string;
  }) => apiClient.patch(`/tickets/${id}`, data),
  
  assign: (id: string, data: {
    assignedToId: string;
    note?: string;
  }) => apiClient.post(`/tickets/${id}/assign`, data),
  
  withdraw: (id: string) => apiClient.post(`/tickets/${id}/withdraw`),
  
  addResponse: (id: string, data: {
    content: string;
    isPrivate?: boolean;
    isSolution?: boolean;
  }) => apiClient.post(`/tickets/${id}/responses`, data),
  
  search: (query: string) => 
    apiClient.get('/tickets/search', { params: { q: query } }),
  
  // Legacy endpoints for backward compatibility
  getMyTickets: () => apiClient.get('/tickets/my/tickets'),
  
  getAllTickets: () => apiClient.get('/tickets/all/tickets'),
  
  // Deprecated methods (for backward compatibility)
  respond: (id: string, response: string, status?: string) =>
    apiClient.post(`/tickets/${id}/responses`, { 
      content: response,
      ...(status && { status })
    }),
  
  updateStatus: (id: string, status: string) =>
    apiClient.patch(`/tickets/${id}`, { status }),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => apiClient.get('/dashboard/stats'),
  
  getTeamOverview: () => apiClient.get('/dashboard/team'),
  
  getEmployeeDashboard: () => apiClient.get('/dashboard/employee'),
  
  getManagerDashboard: () => apiClient.get('/dashboard/manager'),
  
  getHRDashboard: () => apiClient.get('/dashboard/hr'),
  
  getAdminDashboard: () => apiClient.get('/dashboard/admin'),
};

// Settings API
export const settingsApi = {
  // Company Settings
  getCompanySettings: (companyId: string) => 
    apiClient.get(`/settings/company/${companyId}`),
  
  createCompanySettings: (companyId: string, data: any) =>
    apiClient.post(`/settings/company/${companyId}`, data),
  
  updateCompanySettings: (companyId: string, data: any) =>
    apiClient.put(`/settings/company/${companyId}`, data),
  
  updateBranding: (companyId: string, branding: any) =>
    apiClient.patch(`/settings/company/${companyId}/branding`, branding),
  
  updatePolicies: (companyId: string, policies: any) =>
    apiClient.patch(`/settings/company/${companyId}/policies`, policies),
  
  updateLocalization: (companyId: string, localization: any) =>
    apiClient.patch(`/settings/company/${companyId}/localization`, localization),
  
  // User Preferences
  getUserPreferences: (userId: string) =>
    apiClient.get(`/settings/preferences/${userId}`),
  
  createUserPreferences: (userId: string, data: any) =>
    apiClient.post(`/settings/preferences/${userId}`, data),
  
  updateUserPreferences: (userId: string, data: any) =>
    apiClient.put(`/settings/preferences/${userId}`, data),
  
  updateNotificationPreferences: (userId: string, notifications: any) =>
    apiClient.patch(`/settings/preferences/${userId}/notifications`, notifications),
  
  updateDashboardPreferences: (userId: string, dashboard: any) =>
    apiClient.patch(`/settings/preferences/${userId}/dashboard`, dashboard),
  
  updateThemePreferences: (userId: string, theme: any) =>
    apiClient.patch(`/settings/preferences/${userId}/theme`, theme),
  
  resetPreferences: (userId: string) =>
    apiClient.post(`/settings/preferences/${userId}/reset`),
  
  // Member Profile
  getMemberProfile: (companyId: string, userId: string) =>
    apiClient.get(`/settings/profile/${companyId}/${userId}`),
  
  updateMemberProfile: (companyId: string, userId: string, data: any) =>
    apiClient.put(`/settings/profile/${companyId}/${userId}`, data),
  
  // Security Settings
  getSecurityPolicy: (companyId: string) =>
    apiClient.get(`/settings/security/${companyId}`),
  
  createSecurityPolicy: (companyId: string, data: any) =>
    apiClient.post(`/settings/security/${companyId}`, data),
  
  updateSecurityPolicy: (companyId: string, data: any) =>
    apiClient.put(`/settings/security/${companyId}`, data),
  
  updatePasswordPolicy: (companyId: string, passwordPolicy: any) =>
    apiClient.patch(`/settings/security/${companyId}/password-policy`, passwordPolicy),
  
  updateSessionConfig: (companyId: string, sessionConfig: any) =>
    apiClient.patch(`/settings/security/${companyId}/session-config`, sessionConfig),
  
  validatePassword: (companyId: string, password: string) =>
    apiClient.post(`/settings/security/${companyId}/validate-password`, { password }),
  
  // Notification Settings
  getNotificationConfig: (companyId: string) =>
    apiClient.get(`/settings/notifications/${companyId}`),
  
  createNotificationConfig: (companyId: string, data: any) =>
    apiClient.post(`/settings/notifications/${companyId}`, data),
  
  updateNotificationConfig: (companyId: string, data: any) =>
    apiClient.put(`/settings/notifications/${companyId}`, data),
  
  addNotificationRule: (companyId: string, rule: any) =>
    apiClient.post(`/settings/notifications/${companyId}/rules`, rule),
  
  updateNotificationRule: (companyId: string, ruleIndex: number, ruleUpdate: any) =>
    apiClient.patch(`/settings/notifications/${companyId}/rules/${ruleIndex}`, ruleUpdate),
  
  removeNotificationRule: (companyId: string, ruleIndex: number) =>
    apiClient.delete(`/settings/notifications/${companyId}/rules/${ruleIndex}`),
  
  updateGlobalToggle: (companyId: string, type: string, enabled: boolean, overrideUserPreferences?: boolean) =>
    apiClient.patch(`/settings/notifications/${companyId}/global-toggle`, { type, enabled, overrideUserPreferences }),
  
  testNotification: (companyId: string, type: string, recipientUserId: string, testData?: any) =>
    apiClient.post(`/settings/notifications/${companyId}/test`, { type, recipientUserId, testData }),

  // Company Policies
  getAllPolicies: (companyId: string) =>
    apiClient.get(`/settings/policies/${companyId}`),
  
  getPolicy: (companyId: string, policyKey: string) =>
    apiClient.get(`/settings/policies/${companyId}/${policyKey}`),
  
  createPolicy: (companyId: string, data: any) =>
    apiClient.post(`/settings/policies/${companyId}`, data),
  
  updatePolicy: (companyId: string, policyKey: string, data: any) =>
    apiClient.put(`/settings/policies/${companyId}/${policyKey}`, data),
  
  togglePolicy: (companyId: string, policyKey: string) =>
    apiClient.patch(`/settings/policies/${companyId}/${policyKey}/toggle`),
  
  bulkUpdatePolicies: (companyId: string, policies: Array<{ policyKey: string; enabled: boolean; config?: any }>) =>
    apiClient.patch(`/settings/policies/${companyId}/bulk`, { policies }),
  
  deletePolicy: (companyId: string, policyKey: string) =>
    apiClient.delete(`/settings/policies/${companyId}/${policyKey}`),
  
  // Integration Settings
  getAllIntegrations: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}`),
  
  getIntegrationStatus: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/status`),
  
  getIntegrationByType: (companyId: string, configType: string) =>
    apiClient.get(`/settings/integrations/${companyId}/${configType}`),
  
  createIntegration: (companyId: string, data: any) =>
    apiClient.post(`/settings/integrations/${companyId}`, data),
  
  updateIntegration: (companyId: string, configType: string, data: any) =>
    apiClient.put(`/settings/integrations/${companyId}/${configType}`, data),
  
  deleteIntegration: (companyId: string, configType: string) =>
    apiClient.delete(`/settings/integrations/${companyId}/${configType}`),
  
  // Email Server Configuration
  getEmailServerConfig: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/email-server`),
  
  createEmailServerConfig: (companyId: string, emailConfig: any) =>
    apiClient.post(`/settings/integrations/${companyId}/email-server`, { emailConfig }),
  
  updateEmailServerConfig: (companyId: string, emailConfig: any) =>
    apiClient.put(`/settings/integrations/${companyId}/email-server`, { emailConfig }),
  
  // Calendar Integration
  getCalendarIntegrations: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/calendar`),
  
  createCalendarIntegration: (companyId: string, calendarConfig: any) =>
    apiClient.post(`/settings/integrations/${companyId}/calendar`, { calendarConfig }),
  
  updateCalendarIntegration: (companyId: string, provider: string, calendarConfig: any) =>
    apiClient.put(`/settings/integrations/${companyId}/calendar/${provider}`, { calendarConfig }),
  
  // API Key Management
  getApiKeys: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/api-keys`),
  
  addApiKey: (companyId: string, apiKey: any) =>
    apiClient.post(`/settings/integrations/${companyId}/api-keys`, { apiKey }),
  
  updateApiKey: (companyId: string, keyId: string, apiKey: any) =>
    apiClient.put(`/settings/integrations/${companyId}/api-keys/${keyId}`, { apiKey }),
  
  removeApiKey: (companyId: string, keyId: string) =>
    apiClient.delete(`/settings/integrations/${companyId}/api-keys/${keyId}`),
  
  // Webhook Management
  getWebhooks: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/webhooks`),
  
  addWebhook: (companyId: string, webhook: any) =>
    apiClient.post(`/settings/integrations/${companyId}/webhooks`, { webhook }),
  
  updateWebhook: (companyId: string, webhookId: string, webhook: any) =>
    apiClient.put(`/settings/integrations/${companyId}/webhooks/${webhookId}`, { webhook }),
  
  removeWebhook: (companyId: string, webhookId: string) =>
    apiClient.delete(`/settings/integrations/${companyId}/webhooks/${webhookId}`),
  
  // Backup Configuration
  getBackupConfig: (companyId: string) =>
    apiClient.get(`/settings/integrations/${companyId}/backup`),
  
  createBackupConfig: (companyId: string, backupConfig: any) =>
    apiClient.post(`/settings/integrations/${companyId}/backup`, { backupConfig }),
  
  updateBackupConfig: (companyId: string, backupConfig: any) =>
    apiClient.put(`/settings/integrations/${companyId}/backup`, { backupConfig }),
  
  // Connection Testing
  testConnection: (companyId: string, testData: any) =>
    apiClient.post(`/settings/integrations/${companyId}/test-connection`, testData),
  
  // Audit Logging
  getAuditLogs: (companyId: string, params?: any) =>
    apiClient.get(`/settings/audit/${companyId}`, { params }),
  
  getRecentAuditLogs: (companyId: string, limit?: number) =>
    apiClient.get(`/settings/audit/${companyId}/recent`, { params: { limit } }),
  
  getAuditStatistics: (companyId: string, days?: number) =>
    apiClient.get(`/settings/audit/${companyId}/statistics`, { params: { days } }),
  
  getEntityAuditHistory: (companyId: string, entityType: string, entityId: string, limit?: number) =>
    apiClient.get(`/settings/audit/${companyId}/entity/${entityType}/${entityId}`, { params: { limit } }),
  
  getUserAuditLogs: (companyId: string, userId: string, params?: any) =>
    apiClient.get(`/settings/audit/${companyId}/user/${userId}`, { params }),
  
  exportAuditLogs: (companyId: string, filter: any) =>
    apiClient.post(`/settings/audit/${companyId}/export`, filter),
  
  archiveOldAuditLogs: (companyId: string, retentionDays?: number) =>
    apiClient.delete(`/settings/audit/${companyId}/archive`, { params: { retentionDays } }),
};

// Project Management Daily Updates & Resources API
export const projectManagementApi = {
  // Daily Updates - Employee
  createDailyUpdate: (projectId: string, data: { date: string; message: string }) =>
    apiClient.post(`/project-management/projects/${projectId}/daily-updates`, data),
  
  getMyDailyUpdates: (projectId: string, params?: { startDate?: string; endDate?: string }) =>
    apiClient.get(`/project-management/projects/${projectId}/daily-updates/me`, { params }),
  
  updateDailyUpdate: (projectId: string, updateId: string, data: { message: string }) =>
    apiClient.patch(`/project-management/projects/${projectId}/daily-updates/${updateId}`, data),
  
  deleteDailyUpdate: (projectId: string, updateId: string) =>
    apiClient.delete(`/project-management/projects/${projectId}/daily-updates/${updateId}`),
  
  // Daily Updates - Manager
  getAllDailyUpdates: (projectId: string, params?: { memberId?: string; startDate?: string; endDate?: string }) =>
    apiClient.get(`/project-management/projects/${projectId}/daily-updates`, { params }),
  
  getMemberDailyUpdates: (projectId: string, memberId: string, params?: { startDate?: string; endDate?: string }) =>
    apiClient.get(`/project-management/projects/${projectId}/daily-updates/member/${memberId}`, { params }),
  
  // Project Resources
  getProjectResources: (projectId: string) =>
    apiClient.get(`/project-management/projects/${projectId}/resources`),
  
  updateProjectResources: (projectId: string, data: { content: string; links?: Array<{ title: string; url: string }> }) =>
    apiClient.put(`/project-management/projects/${projectId}/resources`, data),
  
  // Leave Calendar
  getLeaveCalendar: (projectId: string, startDate: string, endDate: string) =>
    apiClient.get(`/project-management/projects/${projectId}/leave-calendar`, { 
      params: { startDate, endDate } 
    }),
};

// Employee API
export const employeeApi = {
  // Core Employee CRUD
  create: (data: {
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    jobTitle?: string;
    departmentId?: string;
    managerId?: string;
    hireDate?: string;
    workLocation?: string;
    employmentType?: string;
    salaryBand?: string;
    bio?: string;
    linkedinUrl?: string;
    githubUrl?: string;
    personalWebsite?: string;
    phoneNumber?: string;
    address?: string;
    city?: string;
    country?: string;
    timezone?: string;
  }) => apiClient.post('/employees', data),
  
  getDirectory: (params?: {
    search?: string;
    departmentId?: string;
    role?: string;
    employmentType?: string;
    workLocation?: string;
    skills?: string[];
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => apiClient.get('/employees/directory', { params }),
  
  search: (query: string) => 
    apiClient.get('/employees/search', { params: { q: query } }),
  
  getById: (id: string) => apiClient.get(`/employees/${id}`),
  
  update: (id: string, data: {
    firstName?: string;
    lastName?: string;
    jobTitle?: string;
    departmentId?: string;
    managerId?: string;
    hireDate?: string;
    workLocation?: string;
    employmentType?: string;
    salaryBand?: string;
    performanceRating?: number;
    lastPromotionDate?: string;
    nextReviewDate?: string;
    bio?: string;
    linkedinUrl?: string;
    githubUrl?: string;
    personalWebsite?: string;
    phoneNumber?: string;
    address?: string;
    city?: string;
    country?: string;
    timezone?: string;
  }) => apiClient.put(`/employees/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/employees/${id}`),
  
  // Skills Management
  addSkill: (employeeId: string, data: {
    skillName: string;
    proficiencyLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
    yearsExperience?: number;
    lastUsedDate?: string;
    isPrimary?: boolean;
  }) => apiClient.post(`/employees/${employeeId}/skills`, data),
  
  updateSkill: (employeeId: string, skillId: string, data: {
    proficiencyLevel?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
    yearsExperience?: number;
    lastUsedDate?: string;
    isPrimary?: boolean;
  }) => apiClient.put(`/employees/${employeeId}/skills/${skillId}`, data),
  
  removeSkill: (employeeId: string, skillId: string) =>
    apiClient.delete(`/employees/${employeeId}/skills/${skillId}`),
  
  // Certifications Management
  addCertification: (employeeId: string, data: {
    certificationName: string;
    issuingOrganization: string;
    issueDate: string;
    expirationDate?: string;
    credentialId?: string;
    credentialUrl?: string;
    isActive?: boolean;
  }) => apiClient.post(`/employees/${employeeId}/certifications`, data),
  
  updateCertification: (employeeId: string, certificationId: string, data: {
    certificationName?: string;
    issuingOrganization?: string;
    issueDate?: string;
    expirationDate?: string;
    credentialId?: string;
    credentialUrl?: string;
    isActive?: boolean;
  }) => apiClient.put(`/employees/${employeeId}/certifications/${certificationId}`, data),
  
  removeCertification: (employeeId: string, certificationId: string) =>
    apiClient.delete(`/employees/${employeeId}/certifications/${certificationId}`),
  
  // Emergency Contacts Management
  addEmergencyContact: (employeeId: string, data: {
    contactName: string;
    relationship: string;
    phoneNumber: string;
    email?: string;
    address?: string;
    isPrimary?: boolean;
  }) => apiClient.post(`/employees/${employeeId}/emergency-contacts`, data),
  
  updateEmergencyContact: (employeeId: string, contactId: string, data: {
    contactName?: string;
    relationship?: string;
    phoneNumber?: string;
    email?: string;
    address?: string;
    isPrimary?: boolean;
  }) => apiClient.put(`/employees/${employeeId}/emergency-contacts/${contactId}`, data),
  
  removeEmergencyContact: (employeeId: string, contactId: string) =>
    apiClient.delete(`/employees/${employeeId}/emergency-contacts/${contactId}`),
  
  // Get potential managers (employees with MANAGER role only)
  getPotentialManagers: async () => {
    // Fetch only employees with MANAGER role
    const response = await apiClient.get('/employees/directory', { 
      params: { role: 'MANAGER', limit: 100 } 
    });
    
    return { data: { employees: response.data.employees || [] } };
  },
};
