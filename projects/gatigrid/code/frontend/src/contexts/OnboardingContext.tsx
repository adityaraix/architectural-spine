import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { companyApi } from '@/lib/api';
import { useAuth } from './AuthContext';

interface OnboardingContextType {
  onboardingComplete: boolean;
  companyName: string;
  userRole: string;
  isLoading: boolean;
  checkOnboardingStatus: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [userRole, setUserRole] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const checkOnboardingStatus = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await companyApi.getOnboardingStatus();
      setOnboardingComplete(response.data.onboardingComplete);
      setCompanyName(response.data.companyName);
      setUserRole(response.data.userRole);
    } catch (error) {
      console.error('Failed to check onboarding status:', error);
      // If the API call fails, assume onboarding is complete to avoid blocking the app
      // This prevents "failed to load" errors when the backend is unavailable
      setOnboardingComplete(true);
      setUserRole(user?.role || 'EMPLOYEE');
    } finally {
      setIsLoading(false);
    }
  };

  const completeOnboarding = async () => {
    try {
      await companyApi.completeOnboarding();
      setOnboardingComplete(true);
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      throw error;
    }
  };

  useEffect(() => {
    if (user) {
      checkOnboardingStatus();
    } else {
      // If no user, set loading to false to prevent infinite loading
      setIsLoading(false);
    }
  }, [user]);

  return (
    <OnboardingContext.Provider
      value={{
        onboardingComplete,
        companyName,
        userRole,
        isLoading,
        checkOnboardingStatus,
        completeOnboarding,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}