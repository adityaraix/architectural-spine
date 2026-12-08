import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, User, X, Plus, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { projectApi, employeeApi } from '@/lib/api';
import type { Project, EmployeeBasic } from '@/types/hrms';

interface TeamManagementDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTeamUpdated: () => void;
}

export function TeamManagementDialog({
  project,
  open,
  onOpenChange,
  onTeamUpdated,
}: TeamManagementDialogProps) {
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<EmployeeBasic[]>([]);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (open && project) {
      loadEmployees();
    }
  }, [open, project]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const response = await employeeApi.getDirectory({ limit: 100 });
      
      // Backend returns { employees: [...], total, page, limit, totalPages }
      const allEmployees = response.data.employees || [];
      
      // Filter out employees already in the project
      const currentMemberIds = project?.members?.map(m => m.companyMemberId) || [];
      const availableEmployees = allEmployees.filter(
        emp => !currentMemberIds.includes(emp.id)
      );
      
      setEmployees(availableEmployees);
    } catch (error) {
      console.error('Failed to load employees:', error);
      toast({
        title: 'Error',
        description: 'Failed to load employees.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEmployee = (employeeId: string) => {
    setSelectedEmployees(prev =>
      prev.includes(employeeId)
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const handleAssignMembers = async () => {
    if (!project || selectedEmployees.length === 0) return;

    try {
      setLoading(true);
      await projectApi.assignMembers(project.id, selectedEmployees);

      toast({
        title: 'Success',
        description: `${selectedEmployees.length} member(s) assigned successfully!`,
      });

      setSelectedEmployees([]);
      onTeamUpdated();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Failed to assign members:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to assign members.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!project) return;

    try {
      await projectApi.removeMember(project.id, memberId);

      toast({
        title: 'Success',
        description: 'Member removed successfully!',
      });

      onTeamUpdated();
    } catch (error: any) {
      console.error('Failed to remove member:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to remove member.',
        variant: 'destructive',
      });
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const searchLower = searchQuery.toLowerCase();
    const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    return fullName.includes(searchLower) || emp.email.toLowerCase().includes(searchLower);
  });

  if (!project) return null;

  const canAddMore = (project.members?.length || 0) < project.maxMembers;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary">
              <Users className="w-4 h-4 text-primary-foreground" />
            </div>
            Manage Team - {project.title}
          </DialogTitle>
          <DialogDescription>
            Add or remove team members. Max team size: {project.maxMembers}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Team Members */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">
                Current Team ({project.members?.length || 0}/{project.maxMembers})
              </h3>
            </div>
            
            {project.members && project.members.length > 0 ? (
              <ScrollArea className="h-[150px] border rounded-lg p-3">
                <div className="space-y-2">
                  {project.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/30"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs font-semibold">
                          {member.member.user.firstName?.[0] || member.member.user.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {member.member.user.firstName && member.member.user.lastName
                              ? `${member.member.user.firstName} ${member.member.user.lastName}`
                              : member.member.user.email
                            }
                          </p>
                          <p className="text-xs text-muted-foreground">{member.member.user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {member.isProjectManager && (
                          <Badge variant="secondary" className="text-xs">PM</Badge>
                        )}
                        {!member.isProjectManager && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveMember(member.companyMemberId)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-6 border rounded-lg">
                <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No team members yet</p>
              </div>
            )}
          </div>

          {/* Add New Members */}
          {canAddMore && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Add Team Members</h3>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search employees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Employee List */}
              <ScrollArea className="h-[200px] border rounded-lg p-3">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : filteredEmployees.length > 0 ? (
                  <div className="space-y-2">
                    {filteredEmployees.map((employee) => (
                      <div
                        key={employee.id}
                        className={cn(
                          'flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors',
                          selectedEmployees.includes(employee.id)
                            ? 'bg-primary/10 border border-primary'
                            : 'bg-muted/30 hover:bg-muted/50'
                        )}
                        onClick={() => handleToggleEmployee(employee.id)}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs font-semibold">
                            {employee.firstName?.[0] || employee.email[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {employee.firstName && employee.lastName
                                ? `${employee.firstName} ${employee.lastName}`
                                : employee.email
                              }
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {employee.jobTitle || employee.email}
                            </p>
                          </div>
                        </div>
                        {selectedEmployees.includes(employee.id) && (
                          <Badge variant="default" className="text-xs">Selected</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <User className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {searchQuery ? 'No employees found' : 'All employees are already assigned'}
                    </p>
                  </div>
                )}
              </ScrollArea>

              {selectedEmployees.length > 0 && (
                <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg">
                  <span className="text-sm font-medium">
                    {selectedEmployees.length} employee(s) selected
                  </span>
                  <Button
                    onClick={handleAssignMembers}
                    disabled={loading}
                    size="sm"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    Assign Members
                  </Button>
                </div>
              )}
            </div>
          )}

          {!canAddMore && (
            <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <p className="text-sm text-warning-foreground">
                Team is at maximum capacity ({project.maxMembers} members)
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
