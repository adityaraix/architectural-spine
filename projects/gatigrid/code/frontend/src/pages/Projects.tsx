import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Users, Calendar, Play, CheckCircle, Clock, AlertCircle, Filter, Search, SortAsc } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { projectApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import type { Project } from '@/types/hrms';
import { CreateProjectDialog } from '@/components/projects/CreateProjectDialog';
import { ProjectDetailsDialog } from '@/components/projects/ProjectDetailsDialog';
import { TeamManagementDialog } from '@/components/projects/TeamManagementDialog';
import { EditProjectDialog } from '@/components/projects/EditProjectDialog';
import { QuickActionsMenu } from '@/components/projects/QuickActionsMenu';

const statusConfig = {
  ACTIVE: { color: 'bg-success', icon: Play, label: 'Active' },
  COMPLETED: { color: 'bg-primary', icon: CheckCircle, label: 'Completed' },
  EXPIRED: { color: 'bg-destructive', icon: AlertCircle, label: 'Expired' },
};

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [teamManagementProject, setTeamManagementProject] = useState<Project | null>(null);
  const [editProject, setEditProject] = useState<Project | null>(null);
  
  // Filters and sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('deadline');
  
  const { user } = useAuth();
  const { toast } = useToast();

  const loadProjects = async () => {
    try {
      setLoading(true);
      let response;
      
      // Load projects based on user role
      if (user?.role === 'MANAGER' || user?.role === 'ADMIN') {
        response = await projectApi.getAll();
      } else {
        response = await projectApi.getEmployeeProjects();
      }
      
      // Backend returns array directly, not wrapped in data.data
      setProjects(Array.isArray(response.data) ? response.data : []);
    } catch (error: any) {
      console.error('Failed to load projects:', error);
      toast({
        title: 'Error',
        description: 'Failed to load projects. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [user]);

  // Apply filters and sorting whenever projects or filters change
  useEffect(() => {
    applyFiltersAndSort();
  }, [projects, searchQuery, statusFilter, sortBy]);

  const applyFiltersAndSort = () => {
    let filtered = [...projects];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'deadline':
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        case 'deadline-desc':
          return new Date(b.deadline).getTime() - new Date(a.deadline).getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'team-size':
          return b.teamSize - a.teamSize;
        default:
          return 0;
      }
    });

    setFilteredProjects(filtered);
  };

  const handleProjectCreated = () => {
    loadProjects();
    setCreateDialogOpen(false);
  };

  const handleProjectUpdated = () => {
    loadProjects();
    setSelectedProject(null);
  };

  const handleManageTeam = (project: Project) => {
    setTeamManagementProject(project);
  };

  const handleTeamUpdated = () => {
    loadProjects();
    setTeamManagementProject(null);
  };

  const canCreateProjects = user?.role === 'MANAGER' || user?.role === 'ADMIN';

  // Calculate statistics
  const stats = {
    total: projects.length,
    active: projects.filter((p) => p.status === 'ACTIVE').length,
    completed: projects.filter((p) => p.status === 'COMPLETED').length,
    expired: projects.filter((p) => p.status === 'EXPIRED').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Projects</h1>
          <p className="text-muted-foreground">
            {canCreateProjects ? 'Manage and track all team projects' : 'View your assigned projects'}
          </p>
        </div>
        {canCreateProjects && (
          <Button 
            onClick={() => setCreateDialogOpen(true)}
            className="bg-gradient-to-r from-primary to-primary/90 shadow-glow-teal"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        )}
      </div>

      {/* Statistics Cards - Only for Managers/Admins */}
      {canCreateProjects && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Projects</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold text-success">{stats.active}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                  <Play className="w-5 h-5 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-primary">{stats.completed}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Expired</p>
                  <p className="text-2xl font-bold text-destructive">{stats.expired}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      {projects.length > 0 && (
        <Card className="border border-border/50">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SortAsc className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deadline">Deadline (Nearest)</SelectItem>
                  <SelectItem value="deadline-desc">Deadline (Farthest)</SelectItem>
                  <SelectItem value="title">Title (A-Z)</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                  <SelectItem value="team-size">Team Size</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Active Filters Display */}
            {(searchQuery || statusFilter !== 'all') && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                <span className="text-sm text-muted-foreground">
                  Showing {filteredProjects.length} of {projects.length} projects
                </span>
                {(searchQuery || statusFilter !== 'all') && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                    className="h-7 text-xs"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Project Cards */}
      {filteredProjects.length === 0 && projects.length === 0 ? (
        <Card className="border border-border/50 shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Play className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {canCreateProjects 
                ? "Get started by creating your first project"
                : "You haven't been assigned to any projects yet"
              }
            </p>
            {canCreateProjects && (
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Project
              </Button>
            )}
          </CardContent>
        </Card>
      ) : filteredProjects.length === 0 ? (
        <Card className="border border-border/50 shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
            <p className="text-muted-foreground text-center mb-4">
              No projects match your current filters
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project, index) => {
            const config = statusConfig[project.status];
            const StatusIcon = config.icon;
            const teamProgress = project.maxMembers > 0 ? (project.teamSize / project.maxMembers) * 100 : 0;
            const isExpired = project.status === 'EXPIRED';
            const deadline = parseISO(project.deadline);
            
            // Calculate days until deadline
            const now = new Date();
            const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            const isOverdue = daysUntilDeadline < 0;
            const isUrgent = daysUntilDeadline <= 7 && daysUntilDeadline >= 0;
            
            // Deadline badge color
            const deadlineBadgeColor = isOverdue 
              ? 'bg-destructive text-destructive-foreground' 
              : isUrgent 
                ? 'bg-warning text-warning-foreground'
                : 'bg-success/10 text-success';

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4 }}
              >
                <Card className="border border-border/50 shadow-card hover:shadow-elevated transition-all duration-300 h-full cursor-pointer group"
                      onClick={() => navigate(`/projects/${project.id}`)}>
                  <CardContent className="p-5">
                    {/* Header with badges and actions */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge className={cn('gap-1 text-xs', config.color, 'text-primary-foreground')}>
                          <StatusIcon className="w-3 h-3" />
                          {config.label}
                        </Badge>
                        <Badge className={cn('gap-1 text-xs', deadlineBadgeColor)}>
                          <Clock className="w-3 h-3" />
                          {isOverdue 
                            ? `${Math.abs(daysUntilDeadline)}d overdue`
                            : `${daysUntilDeadline}d left`
                          }
                        </Badge>
                      </div>
                      {canCreateProjects && (
                        <div onClick={(e) => e.stopPropagation()}>
                          <QuickActionsMenu
                            project={project}
                            onEdit={() => setEditProject(project)}
                            onManageTeam={() => handleManageTeam(project)}
                            onProjectUpdated={loadProjects}
                          />
                        </div>
                      )}
                    </div>

                    {/* Title and Description */}
                    <h3 className="text-base font-heading font-semibold text-foreground mb-1.5 line-clamp-1">
                      {project.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3 min-h-[2.5rem]">
                      {project.description || 'No description provided'}
                    </p>

                    {/* Metrics */}
                    <div className="space-y-3">
                      {/* Team Progress */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            Team
                          </span>
                          <span className="text-xs font-medium">
                            {project.teamSize}/{project.maxMembers}
                          </span>
                        </div>
                        <Progress value={teamProgress} className="h-1.5" />
                      </div>

                      {/* Deadline */}
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span className={cn(isExpired && 'text-destructive')}>
                          {format(deadline, 'MMM d, yyyy')}
                        </span>
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        <span className="text-xs text-muted-foreground">
                          {project.members?.length || 0} member{(project.members?.length || 0) !== 1 ? 's' : ''}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ID: {project.id.slice(0, 6)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <CreateProjectDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onProjectCreated={handleProjectCreated}
      />

      <ProjectDetailsDialog
        project={selectedProject}
        open={!!selectedProject}
        onOpenChange={(open) => !open && setSelectedProject(null)}
        onProjectUpdated={handleProjectUpdated}
        onManageTeam={() => {
          if (selectedProject) {
            handleManageTeam(selectedProject);
          }
        }}
      />

      <TeamManagementDialog
        project={teamManagementProject}
        open={!!teamManagementProject}
        onOpenChange={(open) => !open && setTeamManagementProject(null)}
        onTeamUpdated={handleTeamUpdated}
      />

      <EditProjectDialog
        project={editProject}
        open={!!editProject}
        onOpenChange={(open) => !open && setEditProject(null)}
        onProjectUpdated={() => {
          loadProjects();
          setEditProject(null);
        }}
      />
    </motion.div>
  );
}
