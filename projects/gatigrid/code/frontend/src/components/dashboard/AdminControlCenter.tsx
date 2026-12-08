import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Users,
  Clock,
  Eye,
  History,
  Settings,
  Lock,
  Unlock,
  UserPlus,
} from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { dashboardApi, settingsApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface CompanyPolicy {
  id: string;
  policyKey: string;
  policyName: string;
  description: string;
  enabled: boolean;
  config: Record<string, any>;
  modifiedBy: string;
  createdAt: string;
  updatedAt: string;
  modifier?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface AuditLog {
  id: string;
  action: string;
  actor: string;
  target: string;
  timestamp: string;
  ipAddress?: string;
  status: 'success' | 'failed' | 'pending';
}

// Policy mapping for display purposes
const POLICY_DISPLAY_MAP = {
  'auto_approval_sick_leave': {
    name: 'Auto-Approval for Sick Leave',
    description: 'Automatically approve sick leave requests under 2 days'
  },
  'weekend_work_policy': {
    name: 'Weekend Work Policy',
    description: 'Allow employees to mark weekend attendance for comp-off'
  },
  'leave_balance_lock': {
    name: 'Leave Balance Lock',
    description: 'Prevent negative leave balances'
  },
  'holiday_carry_forward': {
    name: 'Holiday Carry Forward',
    description: 'Allow unused leaves to carry forward to next year'
  }
};

export function AdminControlCenter() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [policyStates, setPolicyStates] = useState<Record<string, boolean>>({});
  const [companyPolicies, setCompanyPolicies] = useState<CompanyPolicy[]>([]);
  const [stats, setStats] = useState({
    systemHealth: 0,
    activeSessions: 0,
    pendingApprovals: 0,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminDashboardData();
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(loadAdminDashboardData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const loadAdminDashboardData = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.getAdminDashboard();
      const data = response.data;
      
      setStats({
        systemHealth: data.stats?.systemHealth || 99.9,
        activeSessions: data.stats?.activeSessions || 0,
        pendingApprovals: data.stats?.pendingApprovals || 0,
      });
      
      // Use real audit logs from backend
      setAuditLogs(data.auditLogs || []);
      
      // Use real policy data from backend
      if (data.companyPolicies && data.companyPolicies.length > 0) {
        setCompanyPolicies(data.companyPolicies);
        const policyStatesFromBackend = Object.fromEntries(
          data.companyPolicies.map((policy: CompanyPolicy) => [policy.policyKey, policy.enabled])
        );
        setPolicyStates(policyStatesFromBackend);
      } else {
        // Initialize with empty state if no policies exist
        setCompanyPolicies([]);
        setPolicyStates({});
      }
    } catch (error) {
      console.error('Failed to load admin dashboard data:', error);
      
      // Fallback to empty/default data if API fails
      setStats({
        systemHealth: 99.9,
        activeSessions: 0,
        pendingApprovals: 0,
      });
      setAuditLogs([]);
      setCompanyPolicies([]);
      setPolicyStates({});
      
      toast({
        title: 'Warning',
        description: 'Failed to load dashboard data. Please refresh the page.',
        variant: 'default',
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePolicy = async (policyKey: string) => {
    const companyId = user?.companyId || user?.company?.id;
    if (!companyId) {
      toast({
        title: 'Error',
        description: 'Company ID not found. Please refresh the page.',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Optimistically update the UI
      setPolicyStates(prev => ({ ...prev, [policyKey]: !prev[policyKey] }));
      
      // Call the backend API
      await settingsApi.togglePolicy(companyId, policyKey);
      
      toast({
        title: 'Policy Updated',
        description: 'Policy has been successfully updated.',
        variant: 'default',
      });
    } catch (error) {
      console.error('Failed to toggle policy:', error);
      
      // Revert the optimistic update on error
      setPolicyStates(prev => ({ ...prev, [policyKey]: !prev[policyKey] }));
      
      toast({
        title: 'Error',
        description: 'Failed to update policy. Please try again.',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg"></div>
            ))}
          </div>
          <div className="h-96 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <Card className="border border-border/50 shadow-card">
        <CardHeader>
          <CardTitle className="text-base font-heading flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            Quick Actions
          </CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              onClick={() => navigate('/team/invite')}
              className="h-16 flex flex-col gap-2 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
            >
              <UserPlus className="w-5 h-5" />
              <span className="text-sm">Invite Employees</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={() => navigate('/departments')}
              className="h-16 flex flex-col gap-2 border-border/50 hover:bg-muted/50"
            >
              <Users className="w-5 h-5" />
              <span className="text-sm">Manage Departments</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="border border-border/50 shadow-card bg-gradient-to-br from-success/5 to-transparent cursor-help">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">System Health</p>
                    <p className="text-2xl font-bold font-heading text-success">{stats.systemHealth}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-success/10">
                    <Activity className="w-5 h-5 text-success" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs max-w-xs">
              Percentage of employees who marked attendance today. Higher is better.
            </p>
          </TooltipContent>
        </Tooltip>

        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active Sessions</p>
                <p className="text-2xl font-bold font-heading">{stats.activeSessions}</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border border-border/50 shadow-card cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => navigate('/leaves/approvals')}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Pending Approvals</p>
                <p className="text-2xl font-bold font-heading text-warning">{stats.pendingApprovals}</p>
              </div>
              <div className="p-3 rounded-xl bg-warning/10">
                <Clock className="w-5 h-5 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="policies" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
          <TabsTrigger value="policies" className="gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Policies</span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-2">
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">Recent Activity</span>
          </TabsTrigger>
        </TabsList>

        {/* Policy Toggles Tab */}
        <TabsContent value="policies" className="space-y-4">
          <Card className="border border-border/50 shadow-card">
            <CardHeader>
              <CardTitle className="text-base font-heading flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                Policy Control Panel
              </CardTitle>
              <CardDescription>Toggle system-wide policies and configurations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {companyPolicies.length > 0 ? (
                  companyPolicies.map((policy) => (
                    <div
                      key={policy.policyKey}
                      className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-card hover:bg-muted/20 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{policy.policyName}</p>
                          <Tooltip>
                            <TooltipTrigger>
                              <Eye className="w-3 h-3 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-xs">
                                Last modified by {policy.modifier ? `${policy.modifier.firstName} ${policy.modifier.lastName}` : 'System'} on {format(new Date(policy.updatedAt), 'MMM d, yyyy')}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{policy.description}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {policy.enabled ? (
                          <Unlock className="w-4 h-4 text-success" />
                        ) : (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        )}
                        <Switch
                          checked={policy.enabled}
                          onCheckedChange={() => togglePolicy(policy.policyKey)}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  // Fallback to display policy keys from POLICY_DISPLAY_MAP if no backend data
                  Object.entries(POLICY_DISPLAY_MAP).map(([policyKey, policyInfo]) => (
                    <div
                      key={policyKey}
                      className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-card hover:bg-muted/20 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{policyInfo.name}</p>
                          <Tooltip>
                            <TooltipTrigger>
                              <Eye className="w-3 h-3 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-xs">
                                Policy not yet configured. Toggle to initialize.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{policyInfo.description}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {policyStates[policyKey] ? (
                          <Unlock className="w-4 h-4 text-success" />
                        ) : (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        )}
                        <Switch
                          checked={policyStates[policyKey] || false}
                          onCheckedChange={() => togglePolicy(policyKey)}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Activity Tab */}
        <TabsContent value="activity" className="space-y-4">
          <Card className="border border-border/50 shadow-card">
            <CardHeader>
              <CardTitle className="text-base font-heading flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                Recent Activity
              </CardTitle>
              <CardDescription>Recent leave requests and system activities (last 7 days)</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="data-table-header px-4 py-3 text-left">Action</th>
                      <th className="data-table-header px-4 py-3 text-left">User</th>
                      <th className="data-table-header px-4 py-3 text-left">Target</th>
                      <th className="data-table-header px-4 py-3 text-left">Timestamp</th>
                      <th className="data-table-header px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.length > 0 ? (
                      auditLogs.map((log) => (
                        <tr key={log.id} className="data-table-row">
                          <td className="px-4 py-3 text-sm font-medium">{log.action}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{log.actor}</td>
                          <td className="px-4 py-3 text-sm">{log.target}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {format(new Date(log.timestamp), 'MMM d, HH:mm')}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge className={cn(
                              "text-xs",
                              log.status === 'success' ? "badge-approved" : "badge-pending"
                            )}>
                              {log.status}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                          No recent activity to display
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
