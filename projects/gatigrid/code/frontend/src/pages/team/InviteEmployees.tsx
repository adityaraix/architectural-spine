import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, Mail, Users, Building, ArrowLeft, Send, Clock, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { inviteApi, departmentApi, employeeApi } from '@/lib/api';

const inviteSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum(['HR', 'MANAGER', 'EMPLOYEE'], {
    required_error: 'Please select a role',
  }),
  jobTitle: z.string().optional(),
  departmentId: z.string().optional(),
  managerMemberId: z.string().optional(),
});

type InviteForm = z.infer<typeof inviteSchema>;

interface Department {
  id: string;
  name: string;
}

interface Manager {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  jobTitle?: string;
}

interface Invite {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  jobTitle?: string;
  status: 'PENDING' | 'USED' | 'EXPIRED';
  manager?: {
    id: string;
    email: string;
  };
  expiresAt: string;
  createdAt: string;
}

export default function InviteEmployees() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingInvites, setIsLoadingInvites] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
    watch,
  } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
  });

  const selectedRole = watch('role');

  // Load departments and invites
  useEffect(() => {
    const loadData = async () => {
      try {
        const [departmentsResponse, invitesResponse, managersResponse] = await Promise.all([
          departmentApi.getAll(),
          inviteApi.getAll(),
          employeeApi.getPotentialManagers(),
        ]);
        setDepartments(departmentsResponse.data);
        setInvites(invitesResponse.data);
        setManagers(managersResponse.data.employees || []);
      } catch (error) {
        console.error('Failed to load data:', error);
        toast({
          title: 'Error',
          description: 'Failed to load data. Please refresh the page.',
          variant: 'destructive',
        });
      } finally {
        setIsLoadingInvites(false);
      }
    };

    loadData();
  }, [toast]);

  const onSubmit = async (data: InviteForm) => {
    setIsLoading(true);
    
    try {
      const response = await inviteApi.create(data);
      
      // In development mode, show the invitation details
      if (process.env.NODE_ENV === 'development') {
        toast({
          title: 'Invitation Created! (Dev Mode)',
          description: (
            <div className="space-y-2">
              <p>Invitation sent to {data.email}</p>
              <div className="p-2 bg-muted rounded text-xs">
                <p><strong>Accept URL:</strong></p>
                <p className="break-all">{response.data.acceptUrl}</p>
                <p className="mt-2"><strong>Temp Password:</strong> {response.data.tempPassword}</p>
              </div>
            </div>
          ),
          duration: 10000, // Show for 10 seconds
        });
      } else {
        toast({
          title: 'Invitation Sent!',
          description: `Invitation sent to ${data.email} successfully.`,
        });
      }
      
      // Refresh invites list
      const invitesResponse = await inviteApi.getAll();
      setInvites(invitesResponse.data);
      
      // Reset form
      reset();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to send invitation. Please try again.';
      
      toast({
        title: 'Invitation Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendInvite = async (inviteId: string, email: string) => {
    try {
      await inviteApi.resend(inviteId);
      toast({
        title: 'Invitation Resent',
        description: `Invitation resent to ${email} successfully.`,
      });
      
      // Refresh invites list
      const invitesResponse = await inviteApi.getAll();
      setInvites(invitesResponse.data);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to resend invitation.';
      toast({
        title: 'Resend Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleCancelInvite = async (inviteId: string, email: string) => {
    try {
      await inviteApi.cancel(inviteId);
      toast({
        title: 'Invitation Cancelled',
        description: `Invitation to ${email} has been cancelled.`,
      });
      
      // Refresh invites list
      const invitesResponse = await inviteApi.getAll();
      setInvites(invitesResponse.data);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to cancel invitation.';
      toast({
        title: 'Cancel Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-300"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'USED':
        return <Badge variant="outline" className="text-green-600 border-green-300"><CheckCircle className="w-3 h-3 mr-1" />Accepted</Badge>;
      case 'EXPIRED':
        return <Badge variant="outline" className="text-red-600 border-red-300"><XCircle className="w-3 h-3 mr-1" />Expired</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getRoleBadge = (role: string) => {
    const colors = {
      ADMIN: 'bg-purple-100 text-purple-800',
      HR: 'bg-blue-100 text-blue-800',
      MANAGER: 'bg-green-100 text-green-800',
      EMPLOYEE: 'bg-gray-100 text-gray-800',
    };
    
    return (
      <Badge className={colors[role as keyof typeof colors] || colors.EMPLOYEE}>
        {role}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/10 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Invite Employees</h1>
              <p className="text-muted-foreground">Send invitations to new team members</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Invite Form */}
          <Card className="border border-border/50 shadow-elevated">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <UserPlus className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Send Invitation</CardTitle>
                  <CardDescription>Invite a new employee to join your team</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-sm font-medium">
                      First Name *
                    </Label>
                    <Input
                      id="firstName"
                      placeholder="John"
                      className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                      {...register('firstName')}
                    />
                    {errors.firstName && (
                      <p className="text-xs text-destructive">{errors.firstName.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-sm font-medium">
                      Last Name *
                    </Label>
                    <Input
                      id="lastName"
                      placeholder="Doe"
                      className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                      {...register('lastName')}
                    />
                    {errors.lastName && (
                      <p className="text-xs text-destructive">{errors.lastName.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email Address *
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john.doe@company.com"
                      className="pl-10 h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role" className="text-sm font-medium">
                    Role *
                  </Label>
                  <Select onValueChange={(value) => setValue('role', value as any)}>
                    <SelectTrigger className="h-11 bg-muted/30 border-border/50">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EMPLOYEE">Employee</SelectItem>
                      <SelectItem value="MANAGER">Manager</SelectItem>
                      <SelectItem value="HR">HR</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.role && (
                    <p className="text-xs text-destructive">{errors.role.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jobTitle" className="text-sm font-medium">
                    Job Title
                  </Label>
                  <Input
                    id="jobTitle"
                    placeholder="Software Engineer"
                    className="h-11 bg-muted/30 border-border/50 focus:border-primary/50 focus:ring-primary/20"
                    {...register('jobTitle')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="departmentId" className="text-sm font-medium">
                    Department
                  </Label>
                  <Select onValueChange={(value) => setValue('departmentId', value)}>
                    <SelectTrigger className="h-11 bg-muted/30 border-border/50">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="managerMemberId" className="text-sm font-medium">
                    Reporting Manager
                  </Label>
                  <Select onValueChange={(value) => setValue('managerMemberId', value === 'none' ? undefined : value)}>
                    <SelectTrigger className="h-11 bg-muted/30 border-border/50">
                      <SelectValue placeholder="Select manager (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Manager</SelectItem>
                      {managers.map((manager) => (
                        <SelectItem key={manager.id} value={manager.id}>
                          {manager.firstName} {manager.lastName} {manager.jobTitle ? `- ${manager.jobTitle}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-glow-teal"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send Invitation
                      </>
                    )}
                  </Button>
                </motion.div>
              </form>
            </CardContent>
          </Card>

          {/* Invitations List */}
          <Card className="border border-border/50 shadow-elevated">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-secondary/10">
                  <Users className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <CardTitle>Sent Invitations ({invites.length})</CardTitle>
                  <CardDescription>Manage pending and sent invitations</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {isLoadingInvites ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : invites.length === 0 ? (
                <div className="text-center py-8">
                  <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No invitations sent yet</h3>
                  <p className="text-muted-foreground">
                    Send your first invitation to start building your team
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {invites.map((invite, index) => (
                    <motion.div
                      key={invite.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="p-4 border border-border/50 rounded-lg bg-muted/20 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <p className="font-medium text-sm">{invite.firstName} {invite.lastName}</p>
                            {getRoleBadge(invite.role)}
                            {getStatusBadge(invite.status)}
                          </div>
                          
                          <p className="text-xs text-muted-foreground mb-1">
                            {invite.email}
                          </p>
                          
                          {invite.jobTitle && (
                            <p className="text-xs text-muted-foreground mb-1">
                              {invite.jobTitle}
                            </p>
                          )}
                          
                          <p className="text-xs text-muted-foreground">
                            Sent {new Date(invite.createdAt).toLocaleDateString()}
                            {invite.status === 'PENDING' && (
                              <span className="ml-2">
                                • Expires {new Date(invite.expiresAt).toLocaleDateString()}
                              </span>
                            )}
                          </p>
                        </div>
                        
                        {invite.status === 'PENDING' && (
                          <div className="flex gap-1 ml-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleResendInvite(invite.id, invite.email)}
                              className="h-8 w-8 p-0"
                              title="Resend invitation"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleCancelInvite(invite.id, invite.email)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                              title="Cancel invitation"
                            >
                              <XCircle className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}