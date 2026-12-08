import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Users, 
  MessageSquare, 
  Calendar,
  CheckCircle,
  AlertTriangle,
  Activity
} from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Project } from '@/types/hrms';
import { ResponseTrendChart } from './ResponseTrendChart';

interface ProjectAnalyticsProps {
  project: Project;
}

export function ProjectAnalytics({ project }: ProjectAnalyticsProps) {
  const analytics = useMemo(() => {
    const now = new Date();
    const deadline = parseISO(project.deadline);
    const daysUntilDeadline = differenceInDays(deadline, now);
    const isOverdue = daysUntilDeadline < 0;

    // Team metrics
    const teamUtilization = project.maxMembers > 0 ? (project.teamSize / project.maxMembers) * 100 : 0;
    const availableSlots = project.maxMembers - project.teamSize;

    // Response metrics
    const totalResponses = project.responses?.length || 0;
    const uniqueResponders = new Set(project.responses?.map(r => r.responderId) || []).size;
    const teamMembers = project.members?.length || 0;
    const participationRate = teamMembers > 0 ? (uniqueResponders / teamMembers) * 100 : 0;

    // Response frequency (responses per member)
    const avgResponsesPerMember = teamMembers > 0 ? totalResponses / teamMembers : 0;

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentResponses = project.responses?.filter(r => 
      parseISO(r.responseDate) >= sevenDaysAgo
    ).length || 0;

    // Members who haven't responded
    const respondedMemberIds = new Set(project.responses?.map(r => r.responderId) || []);
    const nonResponders = project.members?.filter(m => 
      !respondedMemberIds.has(m.companyMemberId)
    ) || [];

    return {
      daysUntilDeadline,
      isOverdue,
      teamUtilization,
      availableSlots,
      totalResponses,
      uniqueResponders,
      participationRate,
      avgResponsesPerMember,
      recentResponses,
      nonResponders,
    };
  }, [project]);

  return (
    <div className="space-y-3">
      {/* Response Trend Chart */}
      {project.responses && project.responses.length > 0 && (
        <ResponseTrendChart responses={project.responses} />
      )}

      {/* Deadline Status */}
      <Card className={cn(
        'border',
        analytics.isOverdue ? 'border-destructive/50 bg-destructive/5' : 'border-border/50'
      )}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Deadline Status
          </CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <p className={cn(
                'text-xl font-bold',
                analytics.isOverdue ? 'text-destructive' : 'text-foreground'
              )}>
                {analytics.isOverdue 
                  ? `${Math.abs(analytics.daysUntilDeadline)} days overdue`
                  : `${analytics.daysUntilDeadline} days remaining`
                }
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Due: {format(parseISO(project.deadline), 'MMM d, yyyy')}
              </p>
            </div>
            {analytics.isOverdue ? (
              <AlertTriangle className="w-7 h-7 text-destructive" />
            ) : analytics.daysUntilDeadline <= 7 ? (
              <AlertTriangle className="w-7 h-7 text-warning" />
            ) : (
              <CheckCircle className="w-7 h-7 text-success" />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              Team Utilization
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold">{Math.round(analytics.teamUtilization)}%</span>
                <Badge variant={analytics.teamUtilization >= 80 ? 'default' : 'secondary'} className="text-xs">
                  {project.teamSize}/{project.maxMembers}
                </Badge>
              </div>
              <Progress value={analytics.teamUtilization} className="h-1.5" />
              <p className="text-xs text-muted-foreground">
                {analytics.availableSlots > 0 
                  ? `${analytics.availableSlots} slot${analytics.availableSlots > 1 ? 's' : ''} available`
                  : 'Team at full capacity'
                }
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Participation Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold">{Math.round(analytics.participationRate)}%</span>
                <Badge variant={analytics.participationRate >= 70 ? 'default' : 'secondary'} className="text-xs">
                  {analytics.uniqueResponders} active
                </Badge>
              </div>
              <Progress value={analytics.participationRate} className="h-1.5" />
              <p className="text-xs text-muted-foreground">
                {analytics.uniqueResponders} of {project.members?.length || 0} members responded
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Response Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="border border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Responses</p>
                <p className="text-xl font-bold mt-0.5">{analytics.totalResponses}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Avg per Member</p>
                <p className="text-xl font-bold mt-0.5">{analytics.avgResponsesPerMember.toFixed(1)}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-success/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Last 7 Days</p>
                <p className="text-xl font-bold mt-0.5">{analytics.recentResponses}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-secondary/10 flex items-center justify-center">
                <Activity className="w-4 h-4 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Non-Responders Alert */}
      {analytics.nonResponders.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border border-warning/50 bg-warning/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2 text-warning">
                <AlertTriangle className="w-4 h-4" />
                Members Without Responses
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="flex flex-wrap gap-1.5">
                {analytics.nonResponders.map((member) => (
                  <Badge key={member.id} variant="outline" className="text-xs">
                    {member.member.user.firstName && member.member.user.lastName
                      ? `${member.member.user.firstName} ${member.member.user.lastName}`
                      : member.member.user.email
                    }
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {analytics.nonResponders.length} member{analytics.nonResponders.length > 1 ? 's' : ''} haven't submitted any updates yet
              </p>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
