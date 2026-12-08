import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet,
  Clock,
  Calendar,
  Bell,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  TrendingUp,
  Timer,
  Briefcase,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { LeaveWallet } from '@/components/leave/LeaveWallet';
import { LeaveApplicationWizard } from '@/components/leave/LeaveApplicationWizard';
import { ClockWidget } from '@/components/dashboard/ClockWidget';
import { useToast } from '@/hooks/use-toast';
import { dashboardApi, attendanceApi } from '@/lib/api';

interface Notification {
  id: string;
  type: 'approval' | 'rejection' | 'reminder' | 'info';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface MyRequest {
  id: string;
  type: string;
  dates: string;
  days: number;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  currentLevel: number;
  totalLevels: number;
}

const notificationIcons = {
  approval: { icon: CheckCircle, color: 'text-success', bg: 'bg-success/10' },
  rejection: { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
  reminder: { icon: AlertCircle, color: 'text-warning', bg: 'bg-warning/10' },
  info: { icon: Bell, color: 'text-info', bg: 'bg-info/10' },
};

export function EmployeeWorkspace() {
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | undefined>();
  const [leaveWizardOpen, setLeaveWizardOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [myRequests, setMyRequests] = useState<MyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadDashboardData();
    loadAttendanceStatus();
    
    // Auto-refresh every 2 minutes for employee workspace
    const interval = setInterval(() => {
      loadDashboardData();
      loadAttendanceStatus();
    }, 2 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const loadAttendanceStatus = async () => {
    try {
      const today = new Date();
      const response = await attendanceApi.getMyAttendance(today.getMonth() + 1, today.getFullYear());
      const todayDateStr = today.toISOString().split('T')[0];
      
      const todayRecord = response.data.attendance.find((record: any) => {
        const recordDate = new Date(record.date);
        const recordDateStr = recordDate.toLocaleDateString('en-CA'); // YYYY-MM-DD format
        return recordDateStr === todayDateStr;
      });
      
      if (todayRecord) {
        setCheckedIn(!!todayRecord.checkInTime && !todayRecord.checkOutTime);
        setCheckInTime(todayRecord.checkInTime);
      } else {
        setCheckedIn(false);
        setCheckInTime(undefined);
      }
    } catch (error) {
      console.error('Failed to load attendance status:', error);
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.getEmployeeDashboard();
      const data = response.data;
      
      setNotifications(data.notifications || []);
      setMyRequests(data.myRequests || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      await attendanceApi.checkIn();
      // Reload attendance status to update the UI
      await loadAttendanceStatus();
      toast({
        title: 'Checked In',
        description: 'You have successfully checked in for today.',
      });
    } catch (error: any) {
      toast({
        title: 'Check-in Failed',
        description: error.response?.data?.message || 'Failed to check in. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleCheckOut = async () => {
    try {
      await attendanceApi.checkOut();
      // Reload attendance status to update the UI
      await loadAttendanceStatus();
      toast({
        title: 'Checked Out',
        description: 'You have successfully checked out for today.',
      });
    } catch (error: any) {
      toast({
        title: 'Check-out Failed',
        description: error.response?.data?.message || 'Failed to check out. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleLeaveSubmit = (data: any) => {
    toast({
      title: 'Leave Request Submitted',
      description: `Your ${data.leaveType?.name} request for ${data.days} days has been sent for approval.`,
    });
    // Reload dashboard data to show the new request
    loadDashboardData();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-32 bg-muted rounded-lg mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-6">
              <div className="h-64 bg-muted rounded-lg"></div>
              <div className="h-48 bg-muted rounded-lg"></div>
            </div>
            <div className="lg:col-span-2 space-y-6">
              <div className="h-32 bg-muted rounded-lg"></div>
              <div className="h-64 bg-muted rounded-lg"></div>
              <div className="h-48 bg-muted rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="border-0 shadow-none bg-gradient-to-r from-primary/10 via-secondary/5 to-transparent overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-heading font-bold text-foreground">
                Good Morning! 👋
              </h2>
              <p className="text-muted-foreground mt-1">
                Here's what's happening with your workspace today.
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-lg font-heading font-semibold">
                  {format(new Date(), 'EEEE, MMMM d')}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Clock & Wallet */}
        <div className="space-y-6">
          <ClockWidget
            checkedIn={checkedIn}
            checkInTime={checkInTime}
            onCheckIn={handleCheckIn}
            onCheckOut={handleCheckOut}
          />
          
          <LeaveWallet onApplyLeave={() => setLeaveWizardOpen(true)} />
        </div>

        {/* Middle Column - My Requests */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button 
              variant="outline" 
              className="h-auto py-4 flex-col gap-2 hover:bg-primary/5 hover:border-primary/30"
              onClick={() => setLeaveWizardOpen(true)}
            >
              <Calendar className="w-5 h-5 text-primary" />
              <span className="text-xs">Apply Leave</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2 hover:bg-secondary/5 hover:border-secondary/30">
              <FileText className="w-5 h-5 text-secondary" />
              <span className="text-xs">View Payslip</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2 hover:bg-warning/5 hover:border-warning/30">
              <Briefcase className="w-5 h-5 text-warning" />
              <span className="text-xs">My Projects</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2 hover:bg-info/5 hover:border-info/30">
              <Timer className="w-5 h-5 text-info" />
              <span className="text-xs">Timesheet</span>
            </Button>
          </div>

          {/* My Leave Requests */}
          <Card className="border border-border/50 shadow-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-heading">My Requests</CardTitle>
                    <CardDescription>Track your leave applications</CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="text-xs">
                  View All
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {myRequests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-4 rounded-lg border border-border/50 bg-card hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{request.type}</p>
                        <Badge className={cn(
                          "text-[10px]",
                          request.status === 'approved' && "badge-approved",
                          request.status === 'pending' && "badge-pending",
                          request.status === 'rejected' && "badge-rejected"
                        )}>
                          {request.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {request.dates} • {request.days} day{request.days !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {differenceInDays(new Date(), new Date(request.submittedAt))}d ago
                    </p>
                  </div>

                  {request.status === 'pending' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Approval Progress</span>
                        <span className="font-medium">
                          Level {request.currentLevel} of {request.totalLevels}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: request.totalLevels }).map((_, i) => (
                          <div
                            key={i}
                            className={cn(
                              "h-1.5 flex-1 rounded-full",
                              i < request.currentLevel - 1 && "bg-success",
                              i === request.currentLevel - 1 && "bg-warning animate-pulse",
                              i >= request.currentLevel && "bg-muted"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className="border border-border/50 shadow-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-secondary/10">
                    <Bell className="w-4 h-4 text-secondary" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-heading">Notifications</CardTitle>
                    <CardDescription>Recent updates and alerts</CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {notifications.filter(n => !n.read).length} new
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {notifications.map((notification, index) => {
                const config = notificationIcons[notification.type];
                const Icon = config.icon;
                
                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg transition-colors",
                      notification.read ? "bg-transparent" : "bg-muted/30"
                    )}
                  >
                    <div className={cn("p-2 rounded-lg", config.bg)}>
                      <Icon className={cn("w-4 h-4", config.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-sm">{notification.title}</p>
                        {!notification.read && (
                          <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {notification.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-1">
                        {format(new Date(notification.timestamp), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Leave Application Wizard */}
      <LeaveApplicationWizard 
        open={leaveWizardOpen} 
        onOpenChange={setLeaveWizardOpen}
        onSubmit={handleLeaveSubmit}
      />
    </div>
  );
}
