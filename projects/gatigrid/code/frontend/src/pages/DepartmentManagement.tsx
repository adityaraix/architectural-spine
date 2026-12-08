import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Building, Users, Plus, Edit, Trash2, UserCircle } from 'lucide-react';
import { departmentApi } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface Department {
  id: string;
  name: string;
  description?: string;
  headId?: string;
  createdAt: string;
  updatedAt: string;
  head?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  _count?: {
    members: number;
  };
}

interface PotentialHead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle?: string;
}

const DepartmentManagement: React.FC = () => {
  const { canAccess } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [potentialHeads, setPotentialHeads] = useState<PotentialHead[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    headId: '',
  });

  const canManageDepartments = canAccess(['ADMIN', 'HR']);

  useEffect(() => {
    fetchDepartments();
    fetchPotentialHeads();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const response = await departmentApi.getAll();
      setDepartments(response.data);
    } catch (error: any) {
      console.error('Failed to fetch departments:', error);
      toast.error(`Failed to load departments: ${error.response?.data?.message || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchPotentialHeads = async () => {
    try {
      const response = await departmentApi.getPotentialHeads();
      setPotentialHeads(response.data);
    } catch (error) {
      console.error('Failed to fetch potential heads:', error);
    }
  };

  const handleCreate = async () => {
    if (!formData.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      await departmentApi.create({
        name: formData.name,
        description: formData.description || undefined,
        headId: formData.headId || undefined,
      });
      
      toast.success('Department created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchDepartments();
    } catch (error: any) {
      console.error('Failed to create department:', error);
      toast.error(`Failed to create department: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleEdit = async () => {
    if (!selectedDepartment) return;
    
    if (!formData.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      await departmentApi.update(selectedDepartment.id, {
        name: formData.name,
        description: formData.description || undefined,
        headId: formData.headId || undefined,
      });
      
      toast.success('Department updated successfully');
      setEditDialogOpen(false);
      resetForm();
      setSelectedDepartment(null);
      fetchDepartments();
    } catch (error: any) {
      console.error('Failed to update department:', error);
      toast.error(`Failed to update department: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleDelete = async (departmentId: string, departmentName: string) => {
    if (!confirm(`Are you sure you want to delete the department "${departmentName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await departmentApi.delete(departmentId);
      toast.success('Department deleted successfully');
      fetchDepartments();
    } catch (error: any) {
      console.error('Failed to delete department:', error);
      toast.error(`Failed to delete department: ${error.response?.data?.message || error.message}`);
    }
  };

  const openEditDialog = (department: Department) => {
    setSelectedDepartment(department);
    setFormData({
      name: department.name,
      description: department.description || '',
      headId: department.headId || '',
    });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      headId: '',
    });
  };

  const handleCreateDialogClose = (open: boolean) => {
    setCreateDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  const handleEditDialogClose = (open: boolean) => {
    setEditDialogOpen(open);
    if (!open) {
      resetForm();
      setSelectedDepartment(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg p-6 shadow-sm h-48"></div>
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
                <Building className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-600 to-indigo-600 bg-clip-text text-transparent">
                Department Management
              </h1>
            </div>
            
            {canManageDepartments && (
              <Dialog open={createDialogOpen} onOpenChange={handleCreateDialogClose}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Department
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Department</DialogTitle>
                    <DialogDescription>
                      Add a new department to your organization
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Department Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Engineering, Marketing"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Brief description of the department"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="headId">Department Head</Label>
                      <Select value={formData.headId || "none"} onValueChange={(value) => setFormData({ ...formData, headId: value === "none" ? "" : value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department head (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No head assigned</SelectItem>
                          {potentialHeads.map((head) => (
                            <SelectItem key={head.id} value={head.id}>
                              {head.firstName} {head.lastName} - {head.jobTitle || head.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => handleCreateDialogClose(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleCreate}>
                        Create Department
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
          
          <p className="text-gray-600">
            Manage your organization's departments and their leadership
          </p>
        </div>

        {/* Departments Grid */}
        {departments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((department) => (
              <Card key={department.id} className="hover:shadow-xl transition-all duration-300 border-0 shadow-lg backdrop-blur-sm bg-white/90">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{department.name}</CardTitle>
                      {department.description && (
                        <CardDescription className="text-sm">
                          {department.description}
                        </CardDescription>
                      )}
                    </div>
                    {canManageDepartments && (
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(department)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(department.id, department.name)}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {department.head ? (
                      <div className="flex items-center gap-2 text-sm">
                        <UserCircle className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="font-medium">
                            {department.head.firstName} {department.head.lastName}
                          </p>
                          <p className="text-xs text-gray-500">{department.head.email}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <UserCircle className="h-4 w-4" />
                        <span>No department head assigned</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span className="text-sm">
                        {department._count?.members || 0} {department._count?.members === 1 ? 'member' : 'members'}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="backdrop-blur-sm bg-white/80 border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <Building className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No departments yet</h3>
              <p className="text-gray-600 mb-4">
                Get started by creating your first department
              </p>
              {canManageDepartments && (
                <Button
                  onClick={() => setCreateDialogOpen(true)}
                  className="bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Department
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={handleEditDialogClose}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Department</DialogTitle>
              <DialogDescription>
                Update department information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Department Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Engineering, Marketing"
                />
              </div>
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the department"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="edit-headId">Department Head</Label>
                <Select value={formData.headId || "none"} onValueChange={(value) => setFormData({ ...formData, headId: value === "none" ? "" : value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department head (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No head assigned</SelectItem>
                    {potentialHeads.map((head) => (
                      <SelectItem key={head.id} value={head.id}>
                        {head.firstName} {head.lastName} - {head.jobTitle || head.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => handleEditDialogClose(false)}>
                  Cancel
                </Button>
                <Button onClick={handleEdit}>
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default DepartmentManagement;
