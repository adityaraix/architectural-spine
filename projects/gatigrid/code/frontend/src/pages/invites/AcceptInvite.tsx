import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserCheck, Building2, Mail, Briefcase, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { inviteApi } from '@/lib/api';

interface InviteDetails {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  jobTitle?: string;
  companyName: string;
  expiresAt: string;
}

export default function AcceptInvite() {
  const [inviteDetails, setInviteDetails] = useState<InviteDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const token = searchParams.get('token') || window.location.pathname.split('/').pop();

  useEffect(() => {
    const loadInviteDetails = async () => {
      if (!token) {
        setError('Invalid invitation link');
        setIsLoading(false);
        return;
      }

      try {
        const response = await inviteApi.getDetails(token);
        setInviteDetails(response.data);
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || 'Invalid or expired invitation';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    loadInviteDetails();
  }, [token]);

  const handleAcceptInvite = async () => {
    if (!token) return;

    setIsAccepting(true);
    
    try {
      const response = await inviteApi.accept(token);
      
      setIsAccepted(true);
      
      toast({
        title: 'Welcome to the team!',
        description: response.data.message,
      });
      
      // Redirect to login after a short delay
      setTimeout(() => {
        navigate('/auth/login', { 
          state: { 
            message: 'Your account has been created! Please log in with your email and temporary password.',
            email: inviteDetails?.email 
          }
        });
      }, 3000);
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to accept invitation. Please try again.';
      
      toast({
        title: 'Acceptance Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsAccepting(false);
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading invitation details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Card className="border border-border/50 shadow-elevated backdrop-blur-sm bg-card/95">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-destructive/10">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                </div>
              </div>
              <CardTitle className="text-xl font-bold text-destructive">
                Invalid Invitation
              </CardTitle>
              <CardDescription>
                {error}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button
                onClick={() => navigate('/auth/login')}
                className="w-full"
              >
                Go to Login
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (isAccepted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <Card className="border border-border/50 shadow-elevated backdrop-blur-sm bg-card/95">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-green-100">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-xl font-bold text-green-600">
                Welcome to the Team!
              </CardTitle>
              <CardDescription>
                Your account has been created successfully. You'll be redirected to login shortly.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">Next steps:</p>
                  <ul className="text-sm space-y-1">
                    <li>• Log in with your email and temporary password</li>
                    <li>• Change your password for security</li>
                    <li>• Complete your profile setup</li>
                    <li>• Explore your new workspace</li>
                  </ul>
                </div>
                
                <Button
                  onClick={() => navigate('/auth/login')}
                  className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary"
                >
                  Go to Login Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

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
        className="w-full max-w-lg relative"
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
                <UserCheck className="w-8 h-8 text-primary-foreground" />
              </div>
            </motion.div>
            <CardTitle className="text-2xl font-heading font-bold">
              Hi {inviteDetails?.firstName}! You're Invited to Join
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Accept your invitation to get started
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {inviteDetails && (
              <div className="space-y-4">
                {/* Company Info */}
                <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-lg">
                  <Building2 className="w-8 h-8 text-primary" />
                  <div>
                    <h3 className="font-semibold text-lg">{inviteDetails.companyName}</h3>
                    <p className="text-sm text-muted-foreground">Company</p>
                  </div>
                </div>

                {/* Invitation Details */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Name</span>
                    </div>
                    <span className="text-sm">{inviteDetails.firstName} {inviteDetails.lastName}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Email</span>
                    </div>
                    <span className="text-sm">{inviteDetails.email}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Role</span>
                    </div>
                    {getRoleBadge(inviteDetails.role)}
                  </div>

                  {inviteDetails.jobTitle && (
                    <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Job Title</span>
                      </div>
                      <span className="text-sm">{inviteDetails.jobTitle}</span>
                    </div>
                  )}
                </div>

                {/* Expiry Warning */}
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    <AlertCircle className="w-4 h-4 inline mr-2" />
                    This invitation expires on {new Date(inviteDetails.expiresAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Accept Button */}
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Button
                    onClick={handleAcceptInvite}
                    disabled={isAccepting}
                    className="w-full h-12 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-glow-teal"
                  >
                    {isAccepting ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Accept Invitation & Create Account
                      </>
                    )}
                  </Button>
                </motion.div>

                <p className="text-xs text-center text-muted-foreground">
                  By accepting this invitation, you agree to create an account and join {inviteDetails.companyName}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          © 2026 GatiGrid. Built for enterprise excellence.
        </p>
      </motion.div>
    </div>
  );
}