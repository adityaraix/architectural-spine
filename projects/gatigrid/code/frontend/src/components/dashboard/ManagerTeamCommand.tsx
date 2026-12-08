import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { dashboardApi, leaveApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  status: 'present' | 'leave' | 'wfh' | 'absent';
  leaveBalance: number;
}

interface PendingApproval {
  id: string;
  employee: {
    name: string;
    department: string;
    email: string;
  };
  type: string;
  dates: string;
  days: number;
  submittedAt: string;
  priority: 'high' | 'medium' | 'low';
}

const statusConfig = {
  present: { label: 'Present', color: 'bg-success', textColor: 'text-success' },
  leave: { label: 'On Leave', color: 'bg-warning', textColor: 'text-warning' },
  wfh: { label: 'WFH', color: 'bg-info', textColor: 'text-info' },
  absent: { label: 'Absent', color: 'bg-destructive', textColor: 'text-destructive' },
};

export function ManagerTeamCommand() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [teamStats, setTeamStats] = useState({
    totalMembers: 0,
    presentToday: 0,
    pendingApprovals: 0,
    capacityConflicts: 0,
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.getManagerDashboard();
      const data = response.data;
      
      setTeamMembers(data.teamMembers || []);
      setPendingApprovals(data.pendingApprovals || []);
      setTeamStats(data.teamStats || {
        totalMembers: 0,
        presentToday: 0,
        pendingApprovals: 0,
        capacityConflicts: 0,
      });
    } catch (error) {
      console.error('Failed to load manager dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveLeave = async (approvalId: string) => {
    try {
      await leaveApi.approveLeave(approvalId, 'Approved from manager dashboard');
      toast({
        title: 'Success',
        description: 'Leave request approved successfully.',
        variant: 'default',
      });
      // Reload dashboard data to reflect changes
      await loadDashboardData();
    } catch (error) {
      console.error('Failed to approve leave:', error);
      toast({
        title: 'Error',
        description: 'Failed to approve leave request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleRejectLeave = async (approvalId: string) => {
    try {
      await leaveApi.rejectLeave(approvalId, 'Rejected from manager dashboard');
      toast({
        title: 'Success',
        description: 'Leave request rejected successfully.',
        variant: 'default',
      });
      // Reload dashboard data to reflect changes
      await loadDashboardData();
    } catch (error) {
      console.error('Failed to reject leave:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject leave request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const presentCount = teamMembers.filter(m => m.status === 'present' || m.status === 'wfh').length;
  const capacityPercentage = teamMembers.length > 0 ? (presentCount / teamMembers.length) * 100 : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-96 bg-muted rounded-lg"></div>
            <div className="h-96 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Team Size</p>
                <p className="text-2xl font-bold font-heading">{teamStats.totalMembers}</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 shadow-card bg-gradient-to-br from-success/5 to-transparent">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Present Today</p>
                <p className="text-2xl font-bold font-heading text-success">{teamStats.presentToday}</p>
              </div>
              <div className="p-3 rounded-xl bg-success/10">
                <CheckCircle className="w-5 h-5 text-success" />
              </div>
            </div>
            <Progress value={capacityPercentage} className="h-1.5 mt-3 [&>div]:bg-success" />
          </CardContent>
        </Card>

        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Pending Approvals</p>
                <p className="text-2xl font-bold font-heading text-warning">{teamStats.pendingApprovals}</p>
              </div>
              <div className="p-3 rounded-xl bg-warning/10">
                <Clock className="w-5 h-5 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Team Status List */}
        <Card className="lg:col-span-2 border border-border/50 shadow-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              My Team Members
            </CardTitle>
            <CardDescription>Current status and leave balance</CardDescription>
          </CardHeader>
          <CardContent>
            {teamMembers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No team members</h3>
                <p className="text-muted-foreground">
                  You don't have any team members assigned yet
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teamMembers.map((member, index) => {
                  const config = statusConfig[member.status];
                  
                  return (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card hover:bg-muted/20 transition-colors"
                    >
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="text-sm bg-gradient-to-br from-primary/80 to-secondary/80 text-primary-foreground">
                            {member.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className={cn(
                          "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
                          config.color
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{member.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className={cn("text-[10px]", config.textColor)}>
                          {config.label}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {member.leaveBalance}d left
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Approvals Widget */}
        <Card className="border border-border/50 shadow-card">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-warning/10">
                <Clock className="w-4 h-4 text-warning" />
              </div>
              <div>
                <CardTitle className="text-base font-heading">Pending Approvals</CardTitle>
                <CardDescription>Team leave requests</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingApprovals.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-success mx-auto mb-4 opacity-50" />
                <h3 className="text-sm font-semibold mb-2">All caught up!</h3>
                <p className="text-xs text-muted-foreground">
                  No pending leave requests
                </p>
              </div>
            ) : (
              pendingApprovals.map((approval, index) => (
                <motion.div
                  key={approval.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    "p-3 rounded-lg border bg-card",
                    approval.priority === 'high' && "border-destructive/30 bg-destructive/5"
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs bg-gradient-to-br from-primary to-secondary text-primary-foreground">
                          {approval.employee.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{approval.employee.name}</p>
                        <p className="text-[10px] text-muted-foreground">{approval.employee.department}</p>
                      </div>
                    </div>
                    {approval.priority === 'high' && (
                      <Badge className="badge-rejected text-[10px]">
                        <Zap className="w-3 h-3 mr-1" />
                        Urgent
                      </Badge>
                    )}
                  </div>
                  
                  <div className="mb-3">
                    <p className="text-xs text-muted-foreground">{approval.type}</p>
                    <p className="text-sm font-medium">{approval.dates} ({approval.days} days)</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 h-8 text-xs bg-success hover:bg-success/90"
                      onClick={() => handleApproveLeave(approval.id)}
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Approve
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="flex-1 h-8 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => handleRejectLeave(approval.id)}
                    >
                      <XCircle className="w-3 h-3 mr-1" />
                      Reject
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
