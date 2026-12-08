import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Users, Mail, Phone, MapPin, Calendar, Grid, List, Plus, Eye, Edit, MoreVertical, Building, Briefcase } from 'lucide-react';
import { employeeApi, departmentApi } from '@/lib/api';
import { EmployeeDirectory as EmployeeDirectoryType, EmployeeBasic, EmployeeSearchFilters, EmployeeDetailed } from '@/types/hrms';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CreateEmployeeDialog } from '@/components/employees/CreateEmployeeDialog';
import { EditEmployeeDialog } from '@/components/employees/EditEmployeeDialog';

const EmployeeDirectory: React.FC = () => {
  const { user, canAccess } = useAuth();
  const [directory, setDirectory] = useState<EmployeeDirectoryType | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDetailed | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDetailed | null>(null);
  const [filters, setFilters] = useState<EmployeeSearchFilters>({
    page: 1,
    limit: 20,
    sortBy: 'firstName',
    sortOrder: 'asc',
  });

  const canManageEmployees = canAccess(['ADMIN', 'HR']);
  const canViewAllEmployees = canAccess(['ADMIN', 'HR', 'MANAGER']);

  // Debug logging
  useEffect(() => {
    console.log('User permissions debug:');
    console.log('Current user:', user);
    console.log('canManageEmployees:', canManageEmployees);
    console.log('canViewAllEmployees:', canViewAllEmployees);
  }, [user, canManageEmployees, canViewAllEmployees]);

  const fetchDirectory = async () => {
    try {
      setLoading(true);
      const response = await employeeApi.getDirectory({
        ...filters,
        search: searchQuery || undefined,
      });
      setDirectory(response.data);
    } catch (error: any) {
      console.error('Failed to fetch employee directory:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      toast.error(`Failed to load employee directory: ${error.response?.data?.message || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await departmentApi.getAll();
      setDepartments(response.data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  useEffect(() => {
    fetchDirectory();
  }, [filters]);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleSearch = () => {
    setFilters(prev => ({ ...prev, page: 1 }));
    fetchDirectory();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleFilterChange = (key: keyof EmployeeSearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      page: 1,
      limit: 20,
      sortBy: 'firstName',
      sortOrder: 'asc',
    });
    setSearchQuery('');
  };

  const handleViewEmployee = async (employeeId: string) => {
    try {
      console.log('Attempting to view employee:', employeeId);
      const response = await employeeApi.getById(employeeId);
      console.log('Employee data loaded for view:', response.data);
      setSelectedEmployee(response.data);
    } catch (error: any) {
      console.error('Failed to fetch employee details:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      toast.error(`Failed to load employee details: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleEditEmployee = async (employeeId: string) => {
    try {
      console.log('Attempting to edit employee:', employeeId);
      const response = await employeeApi.getById(employeeId);
      console.log('Employee data loaded:', response.data);
      setEditingEmployee(response.data);
    } catch (error: any) {
      console.error('Failed to fetch employee details:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      toast.error(`Failed to load employee details: ${error.response?.data?.message || error.message}`);
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HR':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'MANAGER':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'EMPLOYEE':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading && !directory) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-full"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-teal-500 to-indigo-600 rounded-lg">
                <Users className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-indigo-600 bg-clip-text text-transparent">
                Employee Directory
              </h1>
            </div>
            
            {canManageEmployees && (
              <CreateEmployeeDialog onEmployeeCreated={fetchDirectory} />
            )}
          </div>
          
          {/* Search and Filters */}
          <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search employees by name, email, or job title..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="pl-10 border-gray-200 focus:border-teal-500 focus:ring-teal-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSearch}
                      className="bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white px-6"
                    >
                      <Search className="h-4 w-4 mr-2" />
                      Search
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowFilters(!showFilters)}
                      className="border-gray-200 hover:bg-gray-50"
                    >
                      <Filter className="h-4 w-4 mr-2" />
                      Filters
                    </Button>
                    <div className="flex border border-gray-200 rounded-lg">
                      <Button
                        variant={viewMode === 'grid' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                        className="rounded-r-none"
                      >
                        <Grid className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === 'list' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                        className="rounded-l-none"
                      >
                        <List className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Advanced Filters */}
                {showFilters && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-200">
                    <Select value={filters.departmentId || 'all'} onValueChange={(value) => handleFilterChange('departmentId', value === 'all' ? undefined : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={filters.role || 'all'} onValueChange={(value) => handleFilterChange('role', value === 'all' ? undefined : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                        <SelectItem value="HR">HR</SelectItem>
                        <SelectItem value="MANAGER">Manager</SelectItem>
                        <SelectItem value="EMPLOYEE">Employee</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={filters.sortBy || 'firstName'} onValueChange={(value) => handleFilterChange('sortBy', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sort By" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="firstName">First Name</SelectItem>
                        <SelectItem value="lastName">Last Name</SelectItem>
                        <SelectItem value="hireDate">Hire Date</SelectItem>
                        <SelectItem value="jobTitle">Job Title</SelectItem>
                      </SelectContent>
                    </Select>

                    <div className="md:col-span-3 flex justify-end">
                      <Button variant="outline" onClick={clearFilters} size="sm">
                        Clear Filters
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Summary */}
        {directory && (
          <div className="mb-6">
            <p className="text-gray-600">
              Showing {directory.employees.length} of {directory.total} employees
              {searchQuery && ` for "${searchQuery}"`}
            </p>
          </div>
        )}

        {/* Employee Grid/List */}
        {directory && directory.employees.length > 0 ? (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {directory.employees.map((employee) => (
                  <EmployeeCard 
                    key={employee.id} 
                    employee={employee} 
                    onView={handleViewEmployee}
                    onEdit={handleEditEmployee}
                    canManage={canManageEmployees}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {directory.employees.map((employee) => (
                  <EmployeeListItem 
                    key={employee.id} 
                    employee={employee} 
                    onView={handleViewEmployee}
                    onEdit={handleEditEmployee}
                    canManage={canManageEmployees}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No employees found</h3>
              <p className="text-gray-600">
                {searchQuery 
                  ? `No employees match your search for "${searchQuery}"`
                  : 'No employees have been added to the directory yet.'
                }
              </p>
            </CardContent>
          </Card>
        )}

        {/* Employee Detail Modal */}
        <Dialog open={!!selectedEmployee} onOpenChange={() => setSelectedEmployee(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Employee Profile</DialogTitle>
              <DialogDescription>
                View detailed employee information and profile data.
              </DialogDescription>
            </DialogHeader>
            {selectedEmployee && (
              <EmployeeProfileView 
                employee={selectedEmployee} 
                canEdit={canManageEmployees || selectedEmployee.userId === user?.id}
                onClose={() => setSelectedEmployee(null)}
                onEdit={() => {
                  console.log('Edit button clicked from profile view');
                  console.log('canManageEmployees:', canManageEmployees);
                  console.log('selectedEmployee.userId:', selectedEmployee.userId);
                  console.log('user?.id:', user?.id);
                  console.log('Can edit:', canManageEmployees || selectedEmployee.userId === user?.id);
                  setSelectedEmployee(null);
                  setEditingEmployee(selectedEmployee);
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Employee Modal */}
        <EditEmployeeDialog
          employee={editingEmployee}
          open={!!editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onEmployeeUpdated={() => {
            fetchDirectory();
            setEditingEmployee(null);
          }}
        />

        {/* Pagination */}
        {directory && directory.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                disabled={directory.page === 1}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page! - 1 }))}
              >
                Previous
              </Button>
              <span className="flex items-center px-4 py-2 text-sm text-gray-600">
                Page {directory.page} of {directory.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={directory.page === directory.totalPages}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page! + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Employee Card Component
const EmployeeCard: React.FC<{
  employee: EmployeeBasic;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  canManage: boolean;
}> = ({ employee, onView, onEdit, canManage }) => {
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HR':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'MANAGER':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'EMPLOYEE':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Card className="group hover:shadow-xl transition-all duration-300 border-0 shadow-lg backdrop-blur-sm bg-white/90">
      <CardContent className="p-6">
        {/* Employee Header */}
        <div className="flex items-center space-x-4 mb-4">
          <Avatar className="h-12 w-12 ring-2 ring-teal-100">
            <AvatarFallback className="bg-gradient-to-r from-teal-500 to-indigo-600 text-white font-semibold">
              {getInitials(employee.firstName, employee.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">
              {employee.firstName} {employee.lastName}
            </h3>
            <p className="text-sm text-gray-600 truncate">
              {employee.jobTitle || 'No job title'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={`text-xs ${getRoleBadgeColor(employee.role)}`}>
              {employee.role}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onView(employee.id)}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Profile
                </DropdownMenuItem>
                {canManage && (
                  <DropdownMenuItem onClick={() => {
                    console.log('Edit clicked for employee:', employee.id);
                    console.log('canManage:', canManage);
                    onEdit(employee.id);
                  }}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Employee Details */}
        <div className="space-y-3">
          <div className="flex items-center text-sm text-gray-600">
            <Mail className="h-4 w-4 mr-2 text-gray-400" />
            <span className="truncate">{employee.email}</span>
          </div>
          
          {employee.phoneNumber && (
            <div className="flex items-center text-sm text-gray-600">
              <Phone className="h-4 w-4 mr-2 text-gray-400" />
              <span>{employee.phoneNumber}</span>
            </div>
          )}
          
          {employee.workLocation && (
            <div className="flex items-center text-sm text-gray-600">
              <MapPin className="h-4 w-4 mr-2 text-gray-400" />
              <span className="truncate">{employee.workLocation}</span>
            </div>
          )}
          
          {employee.departmentName && (
            <div className="flex items-center text-sm text-gray-600">
              <Building className="h-4 w-4 mr-2 text-gray-400" />
              <span className="truncate">{employee.departmentName}</span>
            </div>
          )}
          
          {employee.hireDate && (
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="h-4 w-4 mr-2 text-gray-400" />
              <span>Joined {formatDate(employee.hireDate)}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-4 pt-4 border-t border-gray-100">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => onView(employee.id)}
            className="w-full group-hover:bg-gradient-to-r group-hover:from-teal-500 group-hover:to-indigo-600 group-hover:text-white group-hover:border-transparent transition-all duration-300"
          >
            <Eye className="h-4 w-4 mr-2" />
            View Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Employee List Item Component
const EmployeeListItem: React.FC<{
  employee: EmployeeBasic;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  canManage: boolean;
}> = ({ employee, onView, onEdit, canManage }) => {
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HR':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'MANAGER':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'EMPLOYEE':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md backdrop-blur-sm bg-white/90">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Avatar className="h-10 w-10 ring-2 ring-teal-100">
              <AvatarFallback className="bg-gradient-to-r from-teal-500 to-indigo-600 text-white font-semibold">
                {getInitials(employee.firstName, employee.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="font-semibold text-gray-900">
                  {employee.firstName} {employee.lastName}
                </h3>
                <Badge className={`text-xs ${getRoleBadgeColor(employee.role)}`}>
                  {employee.role}
                </Badge>
              </div>
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  {employee.jobTitle || 'No job title'}
                </span>
                {employee.departmentName && (
                  <span className="flex items-center gap-1">
                    <Building className="h-3 w-3" />
                    {employee.departmentName}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {employee.email}
                </span>
                {employee.hireDate && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Joined {formatDate(employee.hireDate)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onView(employee.id)}>
              <Eye className="h-4 w-4 mr-2" />
              View
            </Button>
            {canManage && (
              <Button variant="outline" size="sm" onClick={() => {
                console.log('Edit clicked for employee (list view):', employee.id);
                console.log('canManage:', canManage);
                onEdit(employee.id);
              }}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Employee Profile View Component
const EmployeeProfileView: React.FC<{
  employee: EmployeeDetailed;
  canEdit: boolean;
  onClose: () => void;
  onEdit?: () => void;
}> = ({ employee, canEdit, onClose, onEdit }) => {
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getProficiencyColor = (level: string) => {
    switch (level) {
      case 'EXPERT':
        return 'bg-green-100 text-green-800';
      case 'ADVANCED':
        return 'bg-blue-100 text-blue-800';
      case 'INTERMEDIATE':
        return 'bg-yellow-100 text-yellow-800';
      case 'BEGINNER':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4 pb-4 border-b">
        <Avatar className="h-16 w-16 ring-2 ring-teal-100">
          <AvatarFallback className="bg-gradient-to-r from-teal-500 to-indigo-600 text-white font-semibold text-lg">
            {getInitials(employee.firstName, employee.lastName)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900">
            {employee.firstName} {employee.lastName}
          </h2>
          <p className="text-lg text-gray-600">{employee.jobTitle || 'No job title'}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge className="bg-blue-100 text-blue-800">{employee.role}</Badge>
            {employee.employmentType && (
              <Badge variant="outline">{employee.employmentType.replace('_', ' ')}</Badge>
            )}
          </div>
        </div>
        {canEdit && onEdit && (
          <Button onClick={onEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        )}
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="certifications">Certifications</TabsTrigger>
          <TabsTrigger value="contacts">Emergency Contacts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span>{employee.email}</span>
                </div>
                {employee.phoneNumber && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span>{employee.phoneNumber}</span>
                  </div>
                )}
                {employee.workLocation && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span>{employee.workLocation}</span>
                  </div>
                )}
                {employee.departmentName && (
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-gray-400" />
                    <span>{employee.departmentName}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Employment Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Employment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {employee.hireDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span>Hired: {formatDate(employee.hireDate)}</span>
                  </div>
                )}
                {employee.managerName && (
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span>Manager: {employee.managerName}</span>
                  </div>
                )}
                {employee.salaryBand && (
                  <div className="flex items-center gap-2">
                    <span>Salary Band: {employee.salaryBand}</span>
                  </div>
                )}
                {employee.performanceRating && (
                  <div className="flex items-center gap-2">
                    <span>Performance: {employee.performanceRating}/5.0</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Bio */}
          {employee.bio && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{employee.bio}</p>
              </CardContent>
            </Card>
          )}

          {/* Links */}
          {(employee.linkedinUrl || employee.githubUrl || employee.personalWebsite) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {employee.linkedinUrl && (
                  <a href={employee.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline block">
                    LinkedIn Profile
                  </a>
                )}
                {employee.githubUrl && (
                  <a href={employee.githubUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline block">
                    GitHub Profile
                  </a>
                )}
                {employee.personalWebsite && (
                  <a href={employee.personalWebsite} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline block">
                    Personal Website
                  </a>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="skills" className="space-y-4">
          {employee.skills && employee.skills.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {employee.skills.map((skill) => (
                <Card key={skill.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{skill.skillName}</h3>
                      <Badge className={getProficiencyColor(skill.proficiencyLevel)}>
                        {skill.proficiencyLevel}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      {skill.yearsExperience && (
                        <p>Experience: {skill.yearsExperience} years</p>
                      )}
                      {skill.lastUsedDate && (
                        <p>Last used: {formatDate(skill.lastUsedDate)}</p>
                      )}
                      {skill.isPrimary && (
                        <Badge variant="outline" className="text-xs">Primary Skill</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No skills added yet
            </div>
          )}
        </TabsContent>

        <TabsContent value="certifications" className="space-y-4">
          {employee.certifications && employee.certifications.length > 0 ? (
            <div className="space-y-4">
              {employee.certifications.map((cert) => (
                <Card key={cert.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{cert.certificationName}</h3>
                      <Badge variant={cert.isActive ? "default" : "secondary"}>
                        {cert.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>Issued by: {cert.issuingOrganization}</p>
                      <p>Issue Date: {formatDate(cert.issueDate)}</p>
                      {cert.expirationDate && (
                        <p>Expires: {formatDate(cert.expirationDate)}</p>
                      )}
                      {cert.credentialId && (
                        <p>Credential ID: {cert.credentialId}</p>
                      )}
                      {cert.credentialUrl && (
                        <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                          View Credential
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No certifications added yet
            </div>
          )}
        </TabsContent>

        <TabsContent value="contacts" className="space-y-4">
          {employee.emergencyContacts && employee.emergencyContacts.length > 0 ? (
            <div className="space-y-4">
              {employee.emergencyContacts.map((contact) => (
                <Card key={contact.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{contact.contactName}</h3>
                      {contact.isPrimary && (
                        <Badge>Primary Contact</Badge>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>Relationship: {contact.relationship}</p>
                      <p>Phone: {contact.phoneNumber}</p>
                      {contact.email && <p>Email: {contact.email}</p>}
                      {contact.address && <p>Address: {contact.address}</p>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No emergency contacts added yet
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EmployeeDirectory;