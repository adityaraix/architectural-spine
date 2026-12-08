import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useOnboarding } from '@/contexts/OnboardingContext';

interface OnboardingGuardProps {
  children: React.ReactNode;
}

export function OnboardingGuard({ children }: OnboardingGuardProps) {
  const { user } = useAuth();
  const { onboardingComplete, isLoading, userRole } = useOnboarding();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user || isLoading) return;

    const isOnboardingRoute = location.pathname.startsWith('/onboarding');
    const isAuthRoute = location.pathname.startsWith('/auth');

    // If user is not admin, they don't need onboarding
    if (userRole !== 'ADMIN') {
      if (isOnboardingRoute) {
        navigate('/dashboard', { replace: true });
      }
      return;
    }

    // Admin user logic
    if (!onboardingComplete && !isOnboardingRoute && !isAuthRoute) {
      // Redirect to onboarding if not complete
      navigate('/onboarding/company', { replace: true });
    } else if (onboardingComplete && isOnboardingRoute) {
      // Redirect to dashboard if onboarding is already complete
      navigate('/dashboard', { replace: true });
    }
  }, [user, onboardingComplete, isLoading, userRole, location.pathname, navigate]);

  // Show loading while checking onboarding status
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}