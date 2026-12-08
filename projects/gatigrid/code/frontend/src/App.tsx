import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { OnboardingProvider } from "@/contexts/OnboardingContext";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

// Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import VerifyEmail from "./pages/auth/VerifyEmail";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import CompanySetup from "./pages/onboarding/CompanySetup";
import DepartmentSetup from "./pages/onboarding/DepartmentSetup";
import InviteEmployees from "./pages/team/InviteEmployees";
import AcceptInvite from "./pages/invites/AcceptInvite";
import Dashboard from "./pages/Dashboard";
import EmployeeDirectory from "./pages/EmployeeDirectory";
import DepartmentManagement from "./pages/DepartmentManagement";
import Leaves from "./pages/Leaves";
import LeaveApprovals from "./pages/LeaveApprovals";
import TeamLeaves from "./pages/TeamLeaves";
import LeaveManagement from "./pages/LeaveManagement";
import LeaveManagementNew from "./pages/LeaveManagementNew";
import Attendance from "./pages/Attendance";
import Holidays from "./pages/Holidays";
import Projects from "./pages/Projects";
import ProjectDashboard from "./pages/ProjectDashboard";
import Tickets from "./pages/Tickets";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <OnboardingProvider>
            <OnboardingGuard>
              <Routes>
                {/* Auth Routes */}
                <Route path="/auth/login" element={<Login />} />
                <Route path="/auth/register" element={<Register />} />
                <Route path="/auth/verify-email" element={<VerifyEmail />} />
                <Route path="/auth/forgot-password" element={<ForgotPassword />} />
                <Route path="/auth/reset-password" element={<ResetPassword />} />
                
                {/* Onboarding Routes */}
                <Route path="/onboarding/company" element={<CompanySetup />} />
                <Route path="/onboarding/departments" element={<DepartmentSetup />} />
                
                {/* Team Management Routes */}
                <Route path="/team/invite" element={<InviteEmployees />} />
                
                {/* Public Invite Routes */}
                <Route path="/invites/accept/:token" element={<AcceptInvite />} />
                
                {/* Protected Dashboard Routes */}
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/employees" element={<EmployeeDirectory />} />
                  <Route path="/departments" element={<DepartmentManagement />} />
                  <Route path="/leaves" element={<LeaveManagementNew />} />
                  <Route path="/leaves/approvals" element={<LeaveApprovals />} />
                  <Route path="/leaves/team" element={<TeamLeaves />} />
                  <Route path="/leaves/management" element={<LeaveManagement />} />
                  <Route path="/leaves/old" element={<Leaves />} />
                  <Route path="/attendance" element={<Attendance />} />
                  <Route path="/holidays" element={<Holidays />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:id" element={<ProjectDashboard />} />
                  <Route path="/tickets" element={<Tickets />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>

                {/* Redirects */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                
                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </OnboardingGuard>
          </OnboardingProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
