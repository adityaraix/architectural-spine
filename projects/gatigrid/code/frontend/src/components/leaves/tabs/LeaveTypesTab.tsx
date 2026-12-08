import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, FileText, CheckCircle, XCircle } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
  description?: string;
  colorCode?: string;
  isActive: boolean;
  createdAt: string;
}

export function LeaveTypesTab() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    paid: true,
    description: '',
    colorCode: '#10B981',
  });

  useEffect(() => {
    loadLeaveTypes();
  }, []);

  const loadLeaveTypes = async () => {
    try {
      setLoading(true);
      const response = await leaveApi.getLeaveTypes();
      setLeaveTypes(response.data);
    } catch (error) {
      console.error('Failed to load leave types:', error);
      toast.error('Failed to load leave types');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.code) {
      toast.error('Name and code are required');
      return;
    }

    try {
      if (editingId) {
        await leaveApi.updateLeaveType(editingId, formData);
        toast.success('Leave type updated successfully');
      } else {
        await leaveApi.createLeaveType(formData);
        toast.success('Leave type created successfully');
      }
      resetForm();
      loadLeaveTypes();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${editingId ? 'update' : 'create'} leave type`);
    }
  };

  const handleEdit = (type: LeaveType) => {
    setEditingId(type.id);
    setFormData({
      name: type.name,
      code: type.code,
      paid: type.paid,
      description: type.description || '',
      colorCode: type.colorCode || '#10B981',
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setShowAddForm(false);
    setEditingId(null);
    setFormData({
      name: '',
      code: '',
      paid: true,
      description: '',
      colorCode: '#10B981',
    });
  };

  const predefinedColors = [
    '#10B981', // Green
    '#3B82F6', // Blue
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#14B8A6', // Teal
    '#F97316', // Orange
  ];

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Leave Types</h2>
          <p className="text-sm text-gray-600 mt-1">Manage company leave types and categories</p>
        </div>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Plus className="h-5 w-5" />
            Add Leave Type
          </button>
        )}
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white rounded-xl border-2 border-teal-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Edit Leave Type' : 'Add New Leave Type'}
            </h3>
            <button
              onClick={resetForm}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Leave Type Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Sick Leave"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g., SL"
                  maxLength={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent uppercase"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this leave type"
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Leave Type
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={formData.paid}
                      onChange={() => setFormData({ ...formData, paid: true })}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700">Paid</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={!formData.paid}
                      onChange={() => setFormData({ ...formData, paid: false })}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700">Unpaid</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="flex gap-2">
                  {predefinedColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, colorCode: color })}
                      className={`w-8 h-8 rounded-lg transition-all ${
                        formData.colorCode === color
                          ? 'ring-2 ring-offset-2 ring-gray-900 scale-110'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
              >
                <Save className="h-4 w-4" />
                {editingId ? 'Update Leave Type' : 'Create Leave Type'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Leave Types List */}
      {leaveTypes.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leave types found</h3>
          <p className="text-gray-600 mb-4">
            Create your first leave type to get started
          </p>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
            >
              Add Leave Type
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {leaveTypes.map((type) => (
            <div
              key={type.id}
              className="bg-white rounded-xl border-2 border-gray-200 p-5 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: type.colorCode || '#6B7280' }}
                  >
                    {type.code}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">{type.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        type.paid 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {type.paid ? 'Paid' : 'Unpaid'}
                      </span>
                      {type.isActive ? (
                        <span className="flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle className="h-3 w-3" />
                          Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <XCircle className="h-3 w-3" />
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {type.description && (
                <p className="text-sm text-gray-600 mb-3">{type.description}</p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">
                  Created {new Date(type.createdAt).toLocaleDateString()}
                </span>
                <button
                  onClick={() => handleEdit(type)}
                  className="flex items-center gap-1 text-teal-600 hover:text-teal-700 text-sm font-medium px-3 py-1 rounded-lg hover:bg-teal-50 transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
