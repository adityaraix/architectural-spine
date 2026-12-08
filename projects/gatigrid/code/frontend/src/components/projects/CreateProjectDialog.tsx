import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CalendarIcon, Users, User } from 'lucide-react';
import { format } from 'date-fns';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { projectApi, employeeApi } from '@/lib/api';

const createProjectSchema = z.object({
  title: z.string().min(2, 'Project title must be at least 2 characters'),
  description: z.string().optional(),
  projectManagerId: z.string().min(1, 'Please select a project manager'),
  deadline: z.date({
    required_error: 'Please select a deadline',
  }),
  teamSize: z.number().min(1, 'Team size must be at least 1'),
});

type CreateProjectForm = z.infer<typeof createProjectSchema>;

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectCreated: () => void;
}

export function CreateProjectDialog({
  open,
  onOpenChange,
  onProjectCreated,
}: CreateProjectDialogProps) {
  const [loading, setLoading] = useState(false);
  const [potentialManagers, setPotentialManagers] = useState<any[]>([]);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<CreateProjectForm>({
    resolver: zodResolver(createProjectSchema),
  });

  const deadline = watch('deadline');

  useEffect(() => {
    if (open) {
      loadPotentialManagers();
    }
  }, [open]);

  const loadPotentialManagers = async () => {
    try {
      // Load employees with MANAGER role who can be project managers
      const response = await employeeApi.getDirectory({ role: 'MANAGER', limit: 100 });
      const managers = response.data.employees || [];
      setPotentialManagers(managers);
    } catch (error) {
      console.error('Failed to load potential managers:', error);
      toast({
        title: 'Warning',
        description: 'Failed to load potential project managers.',
        variant: 'destructive',
      });
    }
  };

  const onSubmit = async (data: CreateProjectForm) => {
    try {
      setLoading(true);
      
      await projectApi.create({
        title: data.title,
        description: data.description,
        projectManagerId: data.projectManagerId,
        deadline: data.deadline.toISOString(),
        teamSize: data.teamSize,
      });

      toast({
        title: 'Success',
        description: 'Project created successfully!',
      });

      reset();
      onProjectCreated();
    } catch (error: any) {
      console.error('Failed to create project:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create project. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary">
              <Users className="w-4 h-4 text-primary-foreground" />
            </div>
            Create New Project
          </DialogTitle>
          <DialogDescription>
            Set up a new project with team members and deadlines.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            {/* Project Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Project Title *</Label>
              <Input
                id="title"
                placeholder="Enter project title"
                {...register('title')}
                className={cn(errors.title && 'border-destructive')}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe the project goals and objectives..."
                className="min-h-[80px]"
                {...register('description')}
              />
            </div>

            {/* Project Manager */}
            <div className="space-y-2">
              <Label>Project Manager *</Label>
              <Select onValueChange={(value) => setValue('projectManagerId', value)}>
                <SelectTrigger className={cn(errors.projectManagerId && 'border-destructive')}>
                  <SelectValue placeholder="Select project manager" />
                </SelectTrigger>
                <SelectContent>
                  {potentialManagers.map((manager) => (
                    <SelectItem key={manager.id} value={manager.id}>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs">
                          <User className="w-3 h-3" />
                        </div>
                        <span>
                          {manager.firstName && manager.lastName
                            ? `${manager.firstName} ${manager.lastName}`
                            : manager.email || 'Unknown User'
                          }
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.projectManagerId && (
                <p className="text-xs text-destructive">{errors.projectManagerId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Deadline */}
              <div className="space-y-2">
                <Label>Deadline *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !deadline && 'text-muted-foreground',
                        errors.deadline && 'border-destructive'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {deadline ? format(deadline, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={deadline}
                      onSelect={(date) => setValue('deadline', date!)}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {errors.deadline && (
                  <p className="text-xs text-destructive">{errors.deadline.message}</p>
                )}
              </div>

              {/* Team Size */}
              <div className="space-y-2">
                <Label htmlFor="teamSize">Max Team Size *</Label>
                <Input
                  id="teamSize"
                  type="number"
                  min="1"
                  placeholder="5"
                  {...register('teamSize', { valueAsNumber: true })}
                  className={cn(errors.teamSize && 'border-destructive')}
                />
                {errors.teamSize && (
                  <p className="text-xs text-destructive">{errors.teamSize.message}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
              <Button
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-primary to-primary/90 shadow-glow-teal"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <Users className="w-4 h-4 mr-2" />
                )}
                Create Project
              </Button>
            </motion.div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}