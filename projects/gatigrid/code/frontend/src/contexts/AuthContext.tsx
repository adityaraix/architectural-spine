import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, UserRole } from '@/types/hrms';
import { authApi } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  hasRole: (...roles: UserRole[]) => boolean;
  canAccess: (requiredRoles: UserRole[]) => boolean;
  refreshUserData: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUserData = useCallback(async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    try {
      const response = await authApi.me();
      const backendUser = response.data;
      
      // Map backend response to frontend User interface
      const refreshedUser: User = {
        id: backendUser.id,
        email: backendUser.email,
        firstName: backendUser.firstName || '',
        lastName: backendUser.lastName || '',
        role: backendUser.memberships?.[0]?.role || 'EMPLOYEE',
        companyId: backendUser.memberships?.[0]?.company?.id,
        company: backendUser.memberships?.[0]?.company,
        joinDate: backendUser.createdAt,
        isActive: backendUser.status === 'ACTIVE',
      };
      
      localStorage.setItem('user', JSON.stringify(refreshedUser));
      setUser(refreshedUser);
    } catch (error) {
      console.error('AuthContext - Failed to refresh user data:', error);
      // If refresh fails, clear invalid session
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      setUser(null);
    }
  }, []);

  useEffect(() => {
    // Check for existing session on mount
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');
    
    if (storedUser && storedToken) {
      try {
        const parsedUser = JSON.parse(storedUser);
        
        // Check if user data looks suspicious (firstName is email prefix or lastName is empty)
        const looksCorrupted = parsedUser.firstName && (
          parsedUser.firstName.includes('@') ||
          parsedUser.firstName === parsedUser.email?.split('@')[0] ||
          !parsedUser.lastName
        );
        
        if (looksCorrupted) {
          setUser(parsedUser); // Set temporarily to avoid loading state
          refreshUserData(); // Refresh in background
        } else {
          setUser(parsedUser);
        }
      } catch (error) {
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
      }
    }
    setIsLoading(false);
  }, [refreshUserData]);

  const login = useCallback((token: string, userData: User) => {
    localStorage.setItem('accessToken', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const updateUser = useCallback((userData: Partial<User>) => {
    if (!user) return;
    
    const updatedUser = { ...user, ...userData };
    
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, [user]);

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  const canAccess = useCallback(
    (requiredRoles: UserRole[]) => {
      if (!user) return false;
      if (requiredRoles.length === 0) return true;
      return requiredRoles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        updateUser,
        hasRole,
        canAccess,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
