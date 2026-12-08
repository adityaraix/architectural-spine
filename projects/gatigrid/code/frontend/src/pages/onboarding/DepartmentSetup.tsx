import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building, Plus, Users, Trash2, Edit, ArrowRight, ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { departmentApi } from '@/lib/api';
import { useOnboarding } from '@/contexts/OnboardingContext';

const departmentSchema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters'),
  description: z.string().optional(),
});

type DepartmentForm = z.infer<typeof departmentSchema>;

interface Department {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
  head?: {
    id: string;
    email: string;
  };
}

export default function DepartmentSetup() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { completeOnboarding } = useOnboarding();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<DepartmentForm>({
    resolver: zodResolver(departmentSchema),
  });

  // Load departments
  const loadDepartments = async () => {
    try {
      const response = await departmentApi.getAll();
      setDepartments(response.data);
    } catch (error) {
      console.error('Failed to load departments:', error);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const onSubmit = async (data: DepartmentForm) => {
    setIsLoading(true);
    
    try {
      if (editingDepartment) {
        await departmentApi.update(editingDepartment.id, data);
        toast({
          title: 'Department Updated!',
          description: 'Department has been updated successfully.',
        });
      } else {
        await departmentApi.create(data);
        toast({
          title: 'Department Created!',
          description: 'New department has been added successfully.',
        });
      }
      
      await loadDepartments();
      setIsDialogOpen(false);
      setEditingDepartment(null);
      reset();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to save department. Please try again.';
      
      toast({
        title: 'Save Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (department: Department) => {
    setEditingDepartment(department);
    setValue('name', department.name);
    setValue('description', department.description || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (departmentId: string) => {
    try {
      await departmentApi.delete(departmentId);
      toast({
        title: 'Department Deleted',
        description: 'Department has been removed successfully.',
      });
      await loadDepartments();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to delete department.';
      toast({
        title: 'Delete Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleFinishSetup = async () => {
    try {
      await completeOnboarding();
      toast({
        title: 'Setup Complete!',
        description: 'Welcome to GatiGrid! Your workspace is ready.',
      });
      navigate('/dashboard');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to complete setup.';
      toast({
        title: 'Setup Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const openCreateDialog = () => {
    setEditingDepartment(null);
    reset();
    setIsDialogOpen(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-4">
      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-1/4 w-1/2 h-1/2 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/4 -left-1/4 w-1/2 h-1/2 bg-gradient-to-tr from-secondary/10 to-primary/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-4xl relative"
      >
        <Card className="border border-border/50 shadow-elevated backdrop-blur-sm bg-card/95">
          <CardHeader className="text-center pb-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex justify-center mb-4"
            >
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary shadow-glow-teal">
                <Building className="w-8 h-8 text-primary-foreground" />
              </div>
            </motion.div>
            <CardTitle className="text-2xl font-heading font-bold">
              Set Up Your Departments
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Organize your company structure by creating departments
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Add Department Button */}
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Departments ({departments.length})</h3>
              
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    onClick={openCreateDialog}
                    className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Department
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>
                      {editingDepartment ? 'Edit Department' : 'Create Department'}
                    </DialogTitle>
                    <DialogDescription>
                      {editingDepartment ? 'Update the department information below.' : 'Create a new department for your organization.'}
                    </DialogDescription>
                  </DialogHeader>
                  
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-sm font-medium">
                        Department Name *
                      </Label>
                      <Input
                        id="name"
                        placeholder="e.g., Engineering, Marketing, HR"
                        className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('name')}
                      />
                      {errors.name && (
                        <p className="text-xs text-destructive">{errors.name.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-sm font-medium">
                        Description
                      </Label>
                      <Textarea
                        id="description"
                        placeholder="Brief description of this department..."
                        className="min-h-[80px] bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                        {...register('description')}
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                      >
                        {isLoading ? (
                          <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                        ) : (
                          editingDepartment ? 'Update' : 'Create'
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Departments Grid */}
            {departments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {departments.map((department, index) => (
                  <motion.div
                    key={department.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="border border-border/50 shadow-card hover:shadow-elevated transition-all duration-300 h-full">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                              <Building className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-sm">{department.name}</h4>
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {department.memberCount} members
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(department)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(department.id)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                        
                        {department.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {department.description}
                          </p>
                        )}
                        
                        {department.head && (
                          <div className="mt-3 pt-3 border-t border-border/50">
                            <p className="text-xs text-muted-foreground">
                              Head: {department.head.email}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Building className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No departments yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first department to organize your team structure
                </p>
                <Button
                  onClick={openCreateDialog}
                  className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Department
                </Button>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-6 border-t border-border/50">
              <Button
                variant="outline"
                onClick={() => navigate('/onboarding/company')}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Company Setup
              </Button>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={handleFinishSetup}
                >
                  Skip for Now
                </Button>
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Button
                    onClick={handleFinishSetup}
                    className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-glow-teal"
                  >
                    Complete Setup
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </motion.div>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          © 2026 GatiGrid. Built for enterprise excellence.
        </p>
      </motion.div>
    </div>
  );
}