import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { authApi } from '@/lib/api';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const token = searchParams.get('token');

  useEffect(() => {
    if (token) {
      verifyEmail(token);
    } else {
      setStatus('error');
      setMessage('Invalid verification link');
    }
  }, [token]);

  const verifyEmail = async (verificationToken: string) => {
    try {
      const response = await authApi.verifyEmail(verificationToken);
      setStatus('success');
      setMessage(response.data.message || 'Email verified successfully!');
      
      toast({
        title: 'Email Verified!',
        description: 'Your account is now active. You can log in.',
      });
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/auth/login');
      }, 3000);
    } catch (error: any) {
      setStatus('error');
      setMessage(error.response?.data?.message || 'Email verification failed');
      
      toast({
        title: 'Verification Failed',
        description: 'The verification link is invalid or expired.',
        variant: 'destructive',
      });
    }
  };

  const handleResendVerification = async () => {
    // This would need the email - for now, redirect to login
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="border border-border/50 shadow-elevated backdrop-blur-sm bg-card/95">
          <CardHeader className="text-center pb-2">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex justify-center mb-4"
            >
              <div className={`flex items-center justify-center w-16 h-16 rounded-2xl ${
                status === 'success' 
                  ? 'bg-gradient-to-br from-green-500 to-green-600' 
                  : status === 'error'
                  ? 'bg-gradient-to-br from-red-500 to-red-600'
                  : 'bg-gradient-to-br from-primary to-secondary'
              } shadow-lg`}>
                {status === 'loading' && <RefreshCw className="w-8 h-8 text-white animate-spin" />}
                {status === 'success' && <CheckCircle className="w-8 h-8 text-white" />}
                {status === 'error' && <XCircle className="w-8 h-8 text-white" />}
              </div>
            </motion.div>
            <CardTitle className="text-2xl font-heading font-bold">
              {status === 'loading' && 'Verifying Email...'}
              {status === 'success' && 'Email Verified!'}
              {status === 'error' && 'Verification Failed'}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {status === 'loading' && 'Please wait while we verify your email address'}
              {status === 'success' && 'Your account is now active and ready to use'}
              {status === 'error' && 'There was a problem verifying your email'}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4 text-center">
            <div className={`p-4 rounded-lg mb-6 ${
              status === 'success' 
                ? 'bg-green-50 border border-green-200 text-green-800' 
                : status === 'error'
                ? 'bg-red-50 border border-red-200 text-red-800'
                : 'bg-muted/30 border border-border/50 text-muted-foreground'
            }`}>
              <p className="text-sm">{message}</p>
            </div>

            {status === 'success' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <p className="text-sm text-muted-foreground mb-4">
                  Redirecting to login page in 3 seconds...
                </p>
                <Button
                  onClick={() => navigate('/auth/login')}
                  className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  Continue to Login
                </Button>
              </motion.div>
            )}

            {status === 'error' && (
              <div className="space-y-4">
                <Button
                  onClick={handleResendVerification}
                  variant="outline"
                  className="w-full"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Go to Login
                </Button>
                <p className="text-xs text-muted-foreground">
                  You can request a new verification email from the login page
                </p>
              </div>
            )}

            {status === 'loading' && (
              <div className="flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Link 
            to="/auth/login" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back to Login
          </Link>
        </div>
      </motion.div>
    </div>
  );
}