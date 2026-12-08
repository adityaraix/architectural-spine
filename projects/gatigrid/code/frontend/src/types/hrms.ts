// GatiGrid HRMS Type Definitions

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type HalfDayType = 'NONE' | 'FIRST_HALF' | 'SECOND_HALF';

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_FOR_RESPONSE' | 'RESOLVED' | 'CLOSED' | 'CANCELLED';

export type TicketCategory = 'IT_SUPPORT' | 'HR_QUERY' | 'FACILITIES' | 'PAYROLL' | 'BENEFITS' | 'EQUIPMENT' | 'ACCESS_REQUEST' | 'OTHER';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'ON_LEAVE';

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';

export type ProficiencyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

export type RecordStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  department?: string;
  managerId?: string;
  avatar?: string;
  phone?: string;
  joinDate: string;
  isActive: boolean;
  // Company information for settings compatibility
  companyId?: string;
  company?: {
    id: string;
    name: string;
  };
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface ApiResponse<T> {
  statusCode: number;
  data: T;
  message: string;
}

export interface LeaveType {
  id: string;
  name: string;
  description?: string;
  maxDays: number;
  isPaid: boolean;
  isCarryForward: boolean;
}

export interface LeavePolicy {
  id: string;
  leaveTypeId: string;
  leaveType: LeaveType;
  allowedDays: number;
  applicableRoles: UserRole[];
  year: number;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  user: User;
  leaveTypeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  approvedBy?: string;
  approver?: User;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  user?: User;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: AttendanceStatus;
  workHours?: number;
  notes?: string;
  isLate: boolean;
}

export interface Holiday {
  id: string;
  name: string;
  date: string; // ISO date string
  companyId: string;
}

export interface Project {
  id: string;
  name: string;
  title: string;
  description?: string;
  deadline: string;
  status: 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  maxMembers: number;
  teamSize: number;
  reportingManagerId: string;
  projectManagerId?: string;
  companyId: string;
  members?: ProjectMember[];
  responses?: ProjectResponse[];
  createdAt?: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  companyMemberId: string;
  isProjectManager: boolean;
  member: {
    id: string;
    user: {
      email: string;
      firstName?: string;
      lastName?: string;
    };
  };
}

export interface ProjectResponse {
  id: string;
  projectId: string;
  responderId: string;
  message: string;
  responseDate: string;
  createdAt: string;
  responder: {
    user: {
      email: string;
      firstName?: string;
      lastName?: string;
    };
  };
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  tags: string[];
  dueDate?: string;
  resolvedAt?: string;
  closedAt?: string;
  withdrawnAt?: string;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    jobTitle?: string;
    department?: {
      id: string;
      name: string;
    };
  };
  assignedTo?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    jobTitle?: string;
    department?: {
      id: string;
      name: string;
    };
  };
  responses?: TicketResponse[];
  attachments?: TicketAttachment[];
  assignments?: TicketAssignment[];
}

export interface TicketResponse {
  id: string;
  content: string;
  isPrivate: boolean;
  isSolution: boolean;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
    jobTitle?: string;
  };
  attachments?: TicketAttachment[];
}

export interface TicketAttachment {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface TicketAssignment {
  id: string;
  assignedAt: string;
  note?: string;
  assignedBy: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
  };
  assignedTo: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
  };
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TicketSearchFilters {
  search?: string;
  status?: TicketStatus;
  category?: TicketCategory;
  priority?: TicketPriority;
  assignedToId?: string;
  createdById?: string;
  tags?: string[];
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DashboardStats {
  totalEmployees: number;
  presentToday: number;
  onLeaveToday: number;
  pendingApprovals: number;
  activeProjects: number;
  openTickets: number;
}

export interface TeamMember {
  user: User;
  attendance: AttendanceRecord;
}

// Navigation Types
export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

// Employee Directory Types
export interface EmployeeSkill {
  id: string;
  skillName: string;
  proficiencyLevel: ProficiencyLevel;
  yearsExperience?: number;
  lastUsedDate?: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeCertification {
  id: string;
  certificationName: string;
  issuingOrganization: string;
  issueDate: string;
  expirationDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyContact {
  id: string;
  contactName: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeBasic {
  id: string;
  userId: string;
  companyId: string;
  employeeId?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: RecordStatus;
  jobTitle?: string;
  departmentId?: string;
  departmentName?: string;
  managerId?: string;
  managerName?: string;
  workLocation?: string;
  employmentType?: EmploymentType;
  hireDate?: string;
  joinDate?: string;
  phoneNumber?: string;
}

export interface EmployeeDetailed extends EmployeeBasic {
  salaryBand?: string;
  performanceRating?: number;
  lastPromotionDate?: string;
  nextReviewDate?: string;
  bio?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  personalWebsite?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  skills?: EmployeeSkill[];
  certifications?: EmployeeCertification[];
  emergencyContacts?: EmergencyContact[];
}

export interface EmployeeDirectory {
  employees: EmployeeBasic[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EmployeeSearchFilters {
  search?: string;
  departmentId?: string;
  role?: UserRole;
  employmentType?: EmploymentType;
  workLocation?: string;
  skills?: string[];
  page?: number;
  limit?: number;
  sortBy?: 'firstName' | 'lastName' | 'hireDate' | 'jobTitle';
  sortOrder?: 'asc' | 'desc';
}
