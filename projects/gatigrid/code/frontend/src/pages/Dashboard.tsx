import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import ProfileSetup from '@/components/profile/ProfileSetup';

// Role-specific dashboard components
import { AdminControlCenter } from '@/components/dashboard/AdminControlCenter';
import { HROperationsHub } from '@/components/dashboard/HROperationsHub';
import { ManagerTeamCommand } from '@/components/dashboard/ManagerTeamCommand';
import { EmployeeWorkspace } from '@/components/dashboard/EmployeeWorkspace';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function Dashboard() {
  const { user, hasRole, refreshUserData } = useAuth();

  // Check if user data looks corrupted and refresh if needed
  useEffect(() => {
    if (user && user.firstName && (
      user.firstName.includes('@') ||
      user.firstName === user.email?.split('@')[0] ||
      !user.lastName
    )) {
      refreshUserData();
    }
  }, [user, refreshUserData]);

  // SIMPLE CHECK: Only show profile setup if firstName or lastName are actually missing
  const needsProfileSetup = user && (
    !user.firstName || 
    !user.lastName ||
    user.firstName.trim().length === 0 ||
    user.lastName.trim().length === 0
  );

  // Show profile setup if needed
  if (needsProfileSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/10 p-6">
        <ProfileSetup 
          onComplete={() => {
            refreshUserData(); // Refresh user data after profile completion
          }}
        />
      </div>
    );
  }

  // Role-based dashboard rendering
  const renderDashboard = () => {
    if (hasRole('SUPER_ADMIN', 'ADMIN')) {
      return <AdminControlCenter />;
    }
    
    if (hasRole('HR')) {
      return <HROperationsHub />;
    }
    
    if (hasRole('MANAGER')) {
      return <ManagerTeamCommand />;
    }
    
    // Default: Employee workspace
    return <EmployeeWorkspace />;
  };

  const getDashboardTitle = () => {
    if (hasRole('SUPER_ADMIN', 'ADMIN')) return 'Control Center';
    if (hasRole('HR')) return 'Operations Hub';
    if (hasRole('MANAGER')) return 'Team Command';
    return 'My Workspace';
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">
            {getDashboardTitle()}
          </h1>
          <p className="text-muted-foreground">
            Welcome back, {user?.firstName}! Here's your overview.
          </p>
        </div>
      </div>

      {/* Role-specific content */}
      {renderDashboard()}
    </motion.div>
  );
}
