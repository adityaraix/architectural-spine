import React, { useState } from 'react';
import { X, Settings, AlertCircle } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
}

interface CreateLeavePolicyDialogProps {
  leaveTypes: LeaveType[];
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateLeavePolicyDialog({ leaveTypes, onClose, onSuccess }: CreateLeavePolicyDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    leaveTypeId: '',
    monthlyQuota: 2,
    yearlyQuota: 24,
    carryForward: false,
    carryForwardMax: 5,
    effectiveFrom: new Date().toISOString().split('T')[0],
    effectiveTo: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.leaveTypeId) {
      newErrors.leaveTypeId = 'Please select a leave type';
    }

    if (formData.monthlyQuota < 0 || formData.monthlyQuota > 31) {
      newErrors.monthlyQuota = 'Monthly quota must be between 0 and 31';
    }

    if (formData.yearlyQuota < 0 || formData.yearlyQuota > 365) {
      newErrors.yearlyQuota = 'Yearly quota must be between 0 and 365';
    }

    if (formData.monthlyQuota * 12 > formData.yearlyQuota) {
      newErrors.general = 'Monthly quota × 12 cannot exceed yearly quota';
    }

    if (formData.carryForward && (formData.carryForwardMax < 0 || formData.carryForwardMax > formData.yearlyQuota)) {
      newErrors.carryForwardMax = 'Carry forward max cannot exceed yearly quota';
    }

    if (!formData.effectiveFrom) {
      newErrors.effectiveFrom = 'Effective from date is required';
    }

    if (formData.effectiveTo && formData.effectiveTo <= formData.effectiveFrom) {
      newErrors.effectiveTo = 'Effective to date must be after effective from date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await leaveApi.createLeavePolicy({
        leaveTypeId: formData.leaveTypeId,
        monthlyQuota: formData.monthlyQuota,
        yearlyQuota: formData.yearlyQuota,
        carryForward: formData.carryForward,
        carryForwardMax: formData.carryForwardMax,
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo || undefined
      });
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create leave policy');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-teal-600" />
            <h2 className="text-xl font-semibold text-gray-900">Create Leave Policy</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errors.general && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-red-700 text-sm">{errors.general}</span>
            </div>
          )}

          {/* Leave Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Leave Type *
            </label>
            <select
              value={formData.leaveTypeId}
              onChange={(e) => setFormData({ ...formData, leaveTypeId: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.leaveTypeId ? 'border-red-300' : 'border-gray-300'
              }`}
            >
              <option value="">Select leave type</option>
              {leaveTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} ({type.code})
                </option>
              ))}
            </select>
            {errors.leaveTypeId && (
              <p className="text-red-600 text-sm mt-1">{errors.leaveTypeId}</p>
            )}
          </div>

          {/* Monthly Quota */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Monthly Quota (days) *
            </label>
            <input
              type="number"
              min="0"
              max="31"
              step="0.5"
              value={formData.monthlyQuota}
              onChange={(e) => setFormData({ ...formData, monthlyQuota: parseFloat(e.target.value) || 0 })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.monthlyQuota ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.monthlyQuota && (
              <p className="text-red-600 text-sm mt-1">{errors.monthlyQuota}</p>
            )}
            <p className="text-gray-500 text-sm mt-1">
              Days credited per month
            </p>
          </div>

          {/* Yearly Quota */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Yearly Quota (days) *
            </label>
            <input
              type="number"
              min="0"
              max="365"
              step="0.5"
              value={formData.yearlyQuota}
              onChange={(e) => setFormData({ ...formData, yearlyQuota: parseFloat(e.target.value) || 0 })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.yearlyQuota ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.yearlyQuota && (
              <p className="text-red-600 text-sm mt-1">{errors.yearlyQuota}</p>
            )}
            <p className="text-gray-500 text-sm mt-1">
              Maximum days that can be accumulated in a year
            </p>
          </div>

          {/* Carry Forward */}
          <div>
            <div className="flex items-center mb-3">
              <input
                type="checkbox"
                id="carryForward"
                checked={formData.carryForward}
                onChange={(e) => setFormData({ ...formData, carryForward: e.target.checked })}
                className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
              />
              <label htmlFor="carryForward" className="ml-2 text-sm font-medium text-gray-700">
                Allow carry forward to next year
              </label>
            </div>

            {formData.carryForward && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Carry Forward (days) *
                </label>
                <input
                  type="number"
                  min="0"
                  max={formData.yearlyQuota}
                  step="0.5"
                  value={formData.carryForwardMax}
                  onChange={(e) => setFormData({ ...formData, carryForwardMax: parseFloat(e.target.value) || 0 })}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    errors.carryForwardMax ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {errors.carryForwardMax && (
                  <p className="text-red-600 text-sm mt-1">{errors.carryForwardMax}</p>
                )}
                <p className="text-gray-500 text-sm mt-1">
                  Maximum days that can be carried forward
                </p>
              </div>
            )}
          </div>

          {/* Effective From */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Effective From *
            </label>
            <input
              type="date"
              value={formData.effectiveFrom}
              onChange={(e) => setFormData({ ...formData, effectiveFrom: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.effectiveFrom ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.effectiveFrom && (
              <p className="text-red-600 text-sm mt-1">{errors.effectiveFrom}</p>
            )}
          </div>

          {/* Effective To */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Effective To (Optional)
            </label>
            <input
              type="date"
              value={formData.effectiveTo}
              onChange={(e) => setFormData({ ...formData, effectiveTo: e.target.value })}
              min={formData.effectiveFrom}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.effectiveTo ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.effectiveTo && (
              <p className="text-red-600 text-sm mt-1">{errors.effectiveTo}</p>
            )}
            <p className="text-gray-500 text-sm mt-1">
              Leave empty for indefinite policy
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Creating...' : 'Create Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}