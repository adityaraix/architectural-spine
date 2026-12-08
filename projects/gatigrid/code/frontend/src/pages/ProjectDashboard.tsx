import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Users, FileText, BarChart3, Settings as SettingsIcon, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { projectApi } from '@/lib/api';
import type { Project } from '@/types/hrms';
import { format, parseISO } from 'date-fns';

// Tab components (will create these next)
import { MyUpdatesTab } from '@/components/project-dashboard/MyUpdatesTab';
import { ResourcesTab } from '@/components/project-dashboard/ResourcesTab';
import { TeamTab } from '@/components/project-dashboard/TeamTab';
import { OverviewTab } from '@/components/project-dashboard/OverviewTab';
import { TeamUpdatesTab } from '@/components/project-dashboard/TeamUpdatesTab';
import { LeaveCalendarTab } from '@/components/project-dashboard/LeaveCalendarTab';
import { AnalyticsTab } from '@/components/project-dashboard/AnalyticsTab';
import { ErrorBoundary } from '@/components/project-dashboard/ErrorBoundary';

const statusConfig = {
  ACTIVE: { color: 'bg-success', label: 'Active' },
  COMPLETED: { color: 'bg-primary', label: 'Completed' },
  EXPIRED: { color: 'bg-destructive', label: 'Expired' },
};

export default function ProjectDashboard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('');

  const isManager = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  useEffect(() => {
    loadProject();
  }, [id]);

  useEffect(() => {
    // Set default tab based on role after project loads
    if (project && !activeTab) {
      setActiveTab(isManager ? 'overview' : 'my-updates');
    }
  }, [project, isManager, activeTab]);

  const loadProject = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const response = await projectApi.getById(id);
      setProject(response.data);
    } catch (error: any) {
      console.error('Failed to load project:', error);
      toast({
        title: 'Error',
        description: 'Failed to load project. Please try again.',
        variant: 'destructive',
      });
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return null;
  }

  const config = statusConfig[project.status];
  const deadline = parseISO(project.deadline);
  const now = new Date();
  const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/projects')}
            className="mb-2 -ml-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Projects
          </Button>
          
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-heading font-bold text-foreground">
              {project.title}
            </h1>
            <Badge className={`${config.color} text-primary-foreground`}>
              {config.label}
            </Badge>
          </div>
          
          <p className="text-muted-foreground mb-3">
            {project.description || 'No description provided'}
          </p>
          
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>Deadline: {format(deadline, 'MMM d, yyyy')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{daysUntilDeadline > 0 ? `${daysUntilDeadline} days left` : `${Math.abs(daysUntilDeadline)} days overdue`}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>{project.teamSize}/{project.maxMembers} members</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="inline-flex h-10 items-center justify-start rounded-md bg-muted p-1 text-muted-foreground w-full overflow-x-auto">
          {isManager && (
            <TabsTrigger value="overview" className="gap-2 whitespace-nowrap">
              <BarChart3 className="w-4 h-4" />
              Overview
            </TabsTrigger>
          )}
          
          <TabsTrigger value="my-updates" className="gap-2 whitespace-nowrap">
            <FileText className="w-4 h-4" />
            My Updates
          </TabsTrigger>
          
          {isManager && (
            <TabsTrigger value="team-updates" className="gap-2 whitespace-nowrap">
              <FileText className="w-4 h-4" />
              Team Updates
            </TabsTrigger>
          )}
          
          {isManager && (
            <TabsTrigger value="leave-calendar" className="gap-2 whitespace-nowrap">
              <Calendar className="w-4 h-4" />
              Leave Calendar
            </TabsTrigger>
          )}
          
          <TabsTrigger value="resources" className="gap-2 whitespace-nowrap">
            <FileText className="w-4 h-4" />
            Resources
          </TabsTrigger>
          
          {isManager && (
            <TabsTrigger value="analytics" className="gap-2 whitespace-nowrap">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
          )}
          
          <TabsTrigger value="team" className="gap-2 whitespace-nowrap">
            <Users className="w-4 h-4" />
            Team
          </TabsTrigger>
        </TabsList>

        {/* Tab Contents */}
        {isManager && (
          <TabsContent value="overview">
            <ErrorBoundary>
              <OverviewTab project={project} />
            </ErrorBoundary>
          </TabsContent>
        )}
        
        <TabsContent value="my-updates">
          <ErrorBoundary>
            <MyUpdatesTab projectId={project.id} />
          </ErrorBoundary>
        </TabsContent>
        
        {isManager && (
          <TabsContent value="team-updates">
            <ErrorBoundary>
              <TeamUpdatesTab projectId={project.id} />
            </ErrorBoundary>
          </TabsContent>
        )}
        
        {isManager && (
          <TabsContent value="leave-calendar">
            <ErrorBoundary>
              <LeaveCalendarTab projectId={project.id} />
            </ErrorBoundary>
          </TabsContent>
        )}
        
        <TabsContent value="resources">
          <ErrorBoundary>
            <ResourcesTab projectId={project.id} editable={isManager} />
          </ErrorBoundary>
        </TabsContent>
        
        {isManager && (
          <TabsContent value="analytics">
            <ErrorBoundary>
              <AnalyticsTab projectId={project.id} />
            </ErrorBoundary>
          </TabsContent>
        )}
        
        <TabsContent value="team">
          <ErrorBoundary>
            <TeamTab projectId={project.id} />
          </ErrorBoundary>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
