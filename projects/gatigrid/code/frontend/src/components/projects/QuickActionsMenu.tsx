import { useState } from 'react';
import { 
  MoreVertical, 
  Edit, 
  Users, 
  CheckCircle, 
  XCircle,
  Trash2,
  Download,
  Copy
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { projectApi } from '@/lib/api';
import type { Project } from '@/types/hrms';

interface QuickActionsMenuProps {
  project: Project;
  onEdit: () => void;
  onManageTeam: () => void;
  onProjectUpdated: () => void;
}

export function QuickActionsMenu({
  project,
  onEdit,
  onManageTeam,
  onProjectUpdated,
}: QuickActionsMenuProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleMarkComplete = async () => {
    try {
      setLoading(true);
      await projectApi.update(project.id, { status: 'COMPLETED' });
      
      toast({
        title: 'Success',
        description: 'Project marked as completed!',
      });
      
      onProjectUpdated();
    } catch (error: any) {
      console.error('Failed to mark project as complete:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update project status.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async () => {
    try {
      setLoading(true);
      await projectApi.update(project.id, { status: 'ACTIVE' });
      
      toast({
        title: 'Success',
        description: 'Project reactivated!',
      });
      
      onProjectUpdated();
    } catch (error: any) {
      console.error('Failed to reactivate project:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update project status.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setLoading(true);
      await projectApi.delete(project.id);
      
      toast({
        title: 'Success',
        description: 'Project deleted successfully!',
      });
      
      onProjectUpdated();
      setDeleteDialogOpen(false);
    } catch (error: any) {
      console.error('Failed to delete project:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete project.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(project.id);
    toast({
      title: 'Copied',
      description: 'Project ID copied to clipboard!',
    });
  };

  const handleExportProject = () => {
    const projectData = {
      id: project.id,
      title: project.title,
      description: project.description,
      deadline: project.deadline,
      status: project.status,
      teamSize: project.teamSize,
      maxMembers: project.maxMembers,
      members: project.members?.map(m => ({
        email: m.member.user.email,
        name: `${m.member.user.firstName || ''} ${m.member.user.lastName || ''}`.trim(),
        isProjectManager: m.isProjectManager,
      })),
      responses: project.responses?.map(r => ({
        date: r.responseDate,
        responder: r.responder.user.email,
        message: r.message,
      })),
    };

    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.replace(/[^a-z0-9]/gi, '_')}_export.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: 'Success',
      description: 'Project data exported successfully!',
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" disabled={loading}>
            <MoreVertical className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={onEdit}>
            <Edit className="w-4 h-4 mr-2" />
            Edit Project
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={onManageTeam}>
            <Users className="w-4 h-4 mr-2" />
            Manage Team
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {project.status === 'ACTIVE' && (
            <DropdownMenuItem onClick={handleMarkComplete}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark Complete
            </DropdownMenuItem>
          )}

          {(project.status === 'COMPLETED' || project.status === 'EXPIRED') && (
            <DropdownMenuItem onClick={handleReactivate}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Reactivate
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={handleExportProject}>
            <Download className="w-4 h-4 mr-2" />
            Export Data
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleCopyId}>
            <Copy className="w-4 h-4 mr-2" />
            Copy Project ID
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem 
            onClick={() => setDeleteDialogOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{project.title}"? This action cannot be undone.
              All project data, team assignments, and responses will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading ? 'Deleting...' : 'Delete Project'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
