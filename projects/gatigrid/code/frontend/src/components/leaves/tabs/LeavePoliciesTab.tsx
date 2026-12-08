import React, { useState, useEffect } from 'react';
import { Plus, Settings, Save, X, FileText, Calendar, Edit2 } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  colorCode?: string;
}

interface LeavePolicy {
  id: string;
  leaveTypeId: string;
  monthlyQuota: number;
  yearlyQuota: number;
  carryForward: boolean;
  carryForwardMax: number;
  minDays?: number;
  maxDays?: number;
  allowProbation: boolean;
  advanceNoticeDays?: number;
  requiresApproval: boolean;
  effectiveFrom: string;
  effectiveTo?: string;
  leaveType: LeaveType;
}

export function LeavePoliciesTab() {
  const [policies, setPolicies] = useState<LeavePolicy[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    leaveTypeId: '',
    monthlyQuota: 0,
    yearlyQuota: 12,
    carryForward: true,
    carryForwardMax: 5,
    minDays: 1,
    maxDays: 30,
    allowProbation: false,
    advanceNoticeDays: 1,
    requiresApproval: true,
    effectiveFrom: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [policiesRes, typesRes] = await Promise.all([
        leaveApi.getLeavePolicies(),
        leaveApi.getLeaveTypes(),
      ]);
      setPolicies(policiesRes.data);
      setLeaveTypes(typesRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load leave policies');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingId && !formData.leaveTypeId) {
      toast.error('Please select a leave type');
      return;
    }

    if (formData.yearlyQuota <= 0) {
      toast.error('Yearly quota must be greater than 0');
      return;
    }

    try {
      if (editingId) {
        await leaveApi.updateLeavePolicy(editingId, formData);
        toast.success('Leave policy updated successfully');
      } else {
        await leaveApi.createLeavePolicy(formData);
        toast.success('Leave policy created successfully');
      }
      resetForm();
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${editingId ? 'update' : 'create'} leave policy`);
    }
  };

  const handleEdit = (policy: LeavePolicy) => {
    setEditingId(policy.id);
    setFormData({
      leaveTypeId: policy.leaveTypeId,
      monthlyQuota: policy.monthlyQuota,
      yearlyQuota: policy.yearlyQuota,
      carryForward: policy.carryForward,
      carryForwardMax: policy.carryForwardMax,
      minDays: policy.minDays || 1,
      maxDays: policy.maxDays || 30,
      allowProbation: policy.allowProbation,
      advanceNoticeDays: policy.advanceNoticeDays || 1,
      requiresApproval: policy.requiresApproval,
      effectiveFrom: policy.effectiveFrom.split('T')[0],
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setShowAddForm(false);
    setEditingId(null);
    setFormData({
      leaveTypeId: '',
      monthlyQuota: 0,
      yearlyQuota: 12,
      carryForward: true,
      carryForwardMax: 5,
      minDays: 1,
      maxDays: 30,
      allowProbation: false,
      advanceNoticeDays: 1,
      requiresApproval: true,
      effectiveFrom: new Date().toISOString().split('T')[0],
    });
  };

  const availableLeaveTypes = leaveTypes.filter(
    type => !policies.some(policy => policy.leaveTypeId === type.id)
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Leave Policies</h2>
          <p className="text-sm text-gray-600 mt-1">Configure leave quotas and rules for each leave type</p>
        </div>
        {!showAddForm && availableLeaveTypes.length > 0 && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Plus className="h-5 w-5" />
            Add Policy
          </button>
        )}
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white rounded-xl border-2 border-teal-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Edit Leave Policy' : 'Add New Leave Policy'}
            </h3>
            <button
              onClick={resetForm}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Leave Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Leave Type *
              </label>
              <select
                value={formData.leaveTypeId}
                onChange={(e) => setFormData({ ...formData, leaveTypeId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                required
                disabled={!!editingId}
              >
                <option value="">Select a leave type</option>
                {editingId ? (
                  // When editing, show only the current leave type
                  leaveTypes
                    .filter(type => type.id === formData.leaveTypeId)
                    .map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} ({type.code})
                      </option>
                    ))
                ) : (
                  // When creating, show available leave types
                  availableLeaveTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} ({type.code})
                    </option>
                  ))
                )}
              </select>
              {editingId && (
                <p className="text-xs text-gray-500 mt-1">Leave type cannot be changed when editing</p>
              )}
            </div>

            {/* Quota Settings */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Quota Settings</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Yearly Quota (days) *
                  </label>
                  <input
                    type="number"
                    value={formData.yearlyQuota}
                    onChange={(e) => setFormData({ ...formData, yearlyQuota: Number(e.target.value) })}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Total days allocated per year</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Monthly Quota (days)
                  </label>
                  <input
                    type="number"
                    value={formData.monthlyQuota}
                    onChange={(e) => setFormData({ ...formData, monthlyQuota: Number(e.target.value) })}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave 0 for no monthly accrual</p>
                </div>
              </div>
            </div>

            {/* Carry Forward Settings */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Carry Forward Settings</h4>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.carryForward}
                    onChange={(e) => setFormData({ ...formData, carryForward: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-sm text-gray-700">Allow carry forward to next year</span>
                </label>

                {formData.carryForward && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Maximum Carry Forward (days)
                    </label>
                    <input
                      type="number"
                      value={formData.carryForwardMax}
                      onChange={(e) => setFormData({ ...formData, carryForwardMax: Number(e.target.value) })}
                      min="0"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">Maximum days that can be carried forward</p>
                  </div>
                )}
              </div>
            </div>

            {/* Leave Constraints */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Leave Constraints</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Days
                  </label>
                  <input
                    type="number"
                    value={formData.minDays || ''}
                    onChange={(e) => setFormData({ ...formData, minDays: e.target.value ? Number(e.target.value) : undefined })}
                    min="0.5"
                    step="0.5"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum days per request</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Maximum Days
                  </label>
                  <input
                    type="number"
                    value={formData.maxDays || ''}
                    onChange={(e) => setFormData({ ...formData, maxDays: e.target.value ? Number(e.target.value) : undefined })}
                    min="1"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Maximum days per request</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Advance Notice (days)
                  </label>
                  <input
                    type="number"
                    value={formData.advanceNoticeDays || ''}
                    onChange={(e) => setFormData({ ...formData, advanceNoticeDays: e.target.value ? Number(e.target.value) : undefined })}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Days before leave start date</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Effective From *
                  </label>
                  <input
                    type="date"
                    value={formData.effectiveFrom}
                    onChange={(e) => setFormData({ ...formData, effectiveFrom: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Additional Settings */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Additional Settings</h4>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.allowProbation}
                    onChange={(e) => setFormData({ ...formData, allowProbation: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-sm text-gray-700">Allow during probation period</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.requiresApproval}
                    onChange={(e) => setFormData({ ...formData, requiresApproval: e.target.checked })}
                    className="rounded text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-sm text-gray-700">Requires approval</span>
                </label>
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
                {editingId ? 'Update Policy' : 'Create Policy'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Policies List */}
      {policies.length === 0 ? (
        <div className="text-center py-12">
          <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leave policies found</h3>
          <p className="text-gray-600 mb-4">
            {availableLeaveTypes.length > 0 
              ? 'Create policies to define leave quotas and rules'
              : 'Create leave types first before adding policies'
            }
          </p>
          {!showAddForm && availableLeaveTypes.length > 0 && (
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
            >
              Add Policy
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {policies.map((policy) => (
            <div
              key={policy.id}
              className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: policy.leaveType.colorCode || '#6B7280' }}
                  >
                    {policy.leaveType.code}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">{policy.leaveType.name}</h3>
                    <p className="text-sm text-gray-600">
                      Effective from {new Date(policy.effectiveFrom).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-xs text-blue-600 mb-1">Yearly Quota</div>
                  <div className="text-xl font-bold text-blue-900">{policy.yearlyQuota} days</div>
                </div>

                {policy.monthlyQuota > 0 && (
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-xs text-green-600 mb-1">Monthly Accrual</div>
                    <div className="text-xl font-bold text-green-900">{policy.monthlyQuota} days</div>
                  </div>
                )}

                {policy.carryForward && (
                  <div className="bg-purple-50 rounded-lg p-3">
                    <div className="text-xs text-purple-600 mb-1">Carry Forward</div>
                    <div className="text-xl font-bold text-purple-900">Max {policy.carryForwardMax}</div>
                  </div>
                )}

                {policy.advanceNoticeDays && (
                  <div className="bg-amber-50 rounded-lg p-3">
                    <div className="text-xs text-amber-600 mb-1">Advance Notice</div>
                    <div className="text-xl font-bold text-amber-900">{policy.advanceNoticeDays} days</div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                {policy.minDays && (
                  <span className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
                    Min: {policy.minDays} days
                  </span>
                )}
                {policy.maxDays && (
                  <span className="text-xs px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
                    Max: {policy.maxDays} days
                  </span>
                )}
                {policy.allowProbation && (
                  <span className="text-xs px-3 py-1 bg-green-100 text-green-700 rounded-full">
                    Probation Allowed
                  </span>
                )}
                {policy.requiresApproval && (
                  <span className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full">
                    Requires Approval
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-gray-100 mt-3">
                <button
                  onClick={() => handleEdit(policy)}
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
