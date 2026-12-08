import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Users, 
  User, 
  MessageSquare, 
  Plus, 
  Send,
  Clock,
  AlertCircle,
  CheckCircle,
  Play,
  UserPlus,
  History,
  BarChart3
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { projectApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { Project, ProjectResponse } from '@/types/hrms';
import { ProjectAnalytics } from './ProjectAnalytics';
import { ResponseHistoryDialog } from './ResponseHistoryDialog';

const responseSchema = z.object({
  message: z.string().min(1, 'Response message is required'),
});

type ResponseForm = z.infer<typeof responseSchema>;

const statusConfig = {
  ACTIVE: { color: 'bg-success', icon: Play, label: 'Active' },
  COMPLETED: { color: 'bg-primary', icon: CheckCircle, label: 'Completed' },
  EXPIRED: { color: 'bg-destructive', icon: AlertCircle, label: 'Expired' },
};

interface ProjectDetailsDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectUpdated: () => void;
  onManageTeam?: () => void;
}

export function ProjectDetailsDialog({
  project,
  open,
  onOpenChange,
  onProjectUpdated,
  onManageTeam,
}: ProjectDetailsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState<ProjectResponse[]>([]);
  const [submittingResponse, setSubmittingResponse] = useState(false);
  const [responseHistoryOpen, setResponseHistoryOpen] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ResponseForm>({
    resolver: zodResolver(responseSchema),
  });

  useEffect(() => {
    if (project && open) {
      loadProjectResponses();
    }
  }, [project, open]);

  const loadProjectResponses = async () => {
    if (!project) return;
    
    try {
      setLoading(true);
      // This would need to be implemented based on the backend API
      // For now, we'll use the responses from the project data
      setResponses(project.responses || []);
    } catch (error) {
      console.error('Failed to load project responses:', error);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitResponse = async (data: ResponseForm) => {
    if (!project) return;

    try {
      setSubmittingResponse(true);
      
      // Determine which endpoint to use based on user role and project assignment
      const isProjectManager = project.members?.some(
        m => m.companyMemberId === user?.id && m.isProjectManager
      );
      
      if (isProjectManager || user?.role === 'MANAGER' || user?.role === 'ADMIN') {
        await projectApi.submitPMResponse(project.id, {
          message: data.message,
          date: new Date().toISOString().split('T')[0],
        });
      } else {
        await projectApi.submitEmployeeResponse(project.id, {
          message: data.message,
          date: new Date().toISOString().split('T')[0],
        });
      }

      toast({
        title: 'Success',
        description: 'Response submitted successfully!',
      });

      reset();
      loadProjectResponses();
      onProjectUpdated();
    } catch (error: any) {
      console.error('Failed to submit response:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to submit response. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmittingResponse(false);
    }
  };

  if (!project) return null;

  const config = statusConfig[project.status];
  const StatusIcon = config.icon;
  const teamProgress = (project.teamSize / project.maxMembers) * 100;
  const isExpired = project.status === 'EXPIRED';
  const deadline = parseISO(project.deadline);
  
  const canManageTeam = user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const isProjectManager = project.members?.some(
    m => m.companyMemberId === user?.id && m.isProjectManager
  );
  const isTeamMember = project.members?.some(m => m.companyMemberId === user?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Badge className={cn('gap-1.5', config.color, 'text-primary-foreground')}>
              <StatusIcon className="w-3 h-3" />
              {config.label}
            </Badge>
            {project.title}
          </DialogTitle>
          <DialogDescription>
            Project details, team members, and progress updates
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
            <TabsTrigger value="responses">Updates</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Deadline
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3">
                  <p className={cn('text-base font-semibold', isExpired && 'text-destructive')}>
                    {format(deadline, 'MMM d, yyyy')}
                  </p>
                  {isExpired && (
                    <p className="text-xs text-destructive flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      Overdue
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Team Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span>{project.teamSize} of {project.maxMembers} members</span>
                      <span>{Math.round(teamProgress)}%</span>
                    </div>
                    <Progress value={teamProgress} className="h-1.5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {project.description && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Description</CardTitle>
                </CardHeader>
                <CardContent className="pb-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">{project.description}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4 max-h-[500px] overflow-y-auto">
            <ProjectAnalytics project={project} />
          </TabsContent>

          <TabsContent value="team" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Team Members ({project.members?.length || 0})
                  </CardTitle>
                  {canManageTeam && onManageTeam && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onOpenChange(false);
                        onManageTeam();
                      }}
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Manage Team
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {project.members && project.members.length > 0 ? (
                  <div className="space-y-3">
                    {project.members.map((member) => (
                      <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs font-semibold">
                          {member.member.user.firstName?.[0] || member.member.user.email[0].toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {member.member.user.firstName && member.member.user.lastName
                              ? `${member.member.user.firstName} ${member.member.user.lastName}`
                              : member.member.user.email
                            }
                          </p>
                          <p className="text-xs text-muted-foreground">{member.member.user.email}</p>
                        </div>
                        {member.isProjectManager && (
                          <Badge variant="secondary" className="text-xs">
                            Project Manager
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No team members assigned yet</p>
                    {canManageTeam && onManageTeam && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          onOpenChange(false);
                          onManageTeam();
                        }}
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Add Team Members
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="responses" className="space-y-3 max-h-[500px] overflow-y-auto">
            {/* Submit Response Form - Only show if user is a team member or PM */}
            {(isTeamMember || isProjectManager) && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    {isProjectManager || user?.role === 'MANAGER' || user?.role === 'ADMIN' 
                      ? 'Submit Progress Report' 
                      : 'Submit Status Update'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-3">
                  <form onSubmit={handleSubmit(onSubmitResponse)} className="space-y-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="message" className="text-xs">
                        {isProjectManager || user?.role === 'MANAGER' || user?.role === 'ADMIN'
                          ? 'Progress Report'
                          : 'Status Update'}
                      </Label>
                      <Textarea
                        id="message"
                        placeholder={
                          isProjectManager || user?.role === 'MANAGER' || user?.role === 'ADMIN'
                            ? "Share project progress, milestones achieved, blockers, and next steps..."
                            : "Share your work status, completed tasks, and any updates..."
                        }
                        className="min-h-[70px] text-sm"
                        {...register('message')}
                      />
                      {errors.message && (
                        <p className="text-xs text-destructive">{errors.message.message}</p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      disabled={submittingResponse}
                      className="w-full"
                      size="sm"
                    >
                      {submittingResponse ? (
                        <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      {isProjectManager || user?.role === 'MANAGER' || user?.role === 'ADMIN'
                        ? 'Submit Progress Report'
                        : 'Submit Status Update'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Responses List */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">Recent Updates</CardTitle>
                  {responses.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setResponseHistoryOpen(true)}
                    >
                      <History className="w-4 h-4 mr-2" />
                      View All
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <ScrollArea className="h-[280px] pr-3">
                  {responses.length > 0 ? (
                    <div className="space-y-3">
                      {responses.slice(0, 10).map((response) => (
                        <div key={response.id} className="border-l-2 border-primary/20 pl-3 pb-3 last:pb-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs font-semibold">
                              {response.responder.user.firstName?.[0] || response.responder.user.email[0].toUpperCase()}
                            </div>
                            <span className="text-xs font-medium">
                              {response.responder.user.firstName && response.responder.user.lastName
                                ? `${response.responder.user.firstName} ${response.responder.user.lastName}`
                                : response.responder.user.email
                              }
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {format(parseISO(response.responseDate), 'MMM d, yyyy')}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{response.message}</p>
                        </div>
                      ))}
                      {responses.length > 10 && (
                        <div className="text-center pt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setResponseHistoryOpen(true)}
                            className="text-xs"
                          >
                            View {responses.length - 10} more updates
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No updates yet</p>
                      {(isTeamMember || isProjectManager) && (
                        <p className="text-xs text-muted-foreground mt-1">Be the first to share an update!</p>
                      )}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Response History Dialog */}
        <ResponseHistoryDialog
          project={project}
          open={responseHistoryOpen}
          onOpenChange={setResponseHistoryOpen}
        />
      </DialogContent>
    </Dialog>
  );
}