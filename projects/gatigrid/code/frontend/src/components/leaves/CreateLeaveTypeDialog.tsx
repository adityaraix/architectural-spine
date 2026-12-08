import React, { useState } from 'react';
import { X, Calendar } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface CreateLeaveTypeDialogProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateLeaveTypeDialog({ onClose, onSuccess }: CreateLeaveTypeDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    paid: true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Leave type name is required';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'Leave type code is required';
    } else if (formData.code.length > 10) {
      newErrors.code = 'Code must be 10 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await leaveApi.createLeaveType({
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        paid: formData.paid
      });
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create leave type');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-teal-600" />
            <h2 className="text-xl font-semibold text-gray-900">Create Leave Type</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Leave Type Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Leave Type Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="e.g., Casual Leave, Sick Leave"
            />
            {errors.name && (
              <p className="text-red-600 text-sm mt-1">{errors.name}</p>
            )}
          </div>

          {/* Leave Type Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Leave Type Code *
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                errors.code ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="e.g., CL, SL"
              maxLength={10}
            />
            {errors.code && (
              <p className="text-red-600 text-sm mt-1">{errors.code}</p>
            )}
            <p className="text-gray-500 text-sm mt-1">
              Short code for the leave type (max 10 characters)
            </p>
          </div>

          {/* Paid/Unpaid */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Leave Type
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="paid"
                  checked={formData.paid === true}
                  onChange={() => setFormData({ ...formData, paid: true })}
                  className="w-4 h-4 text-teal-600 border-gray-300 focus:ring-teal-500"
                />
                <span className="ml-2 text-sm text-gray-700">Paid Leave</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="paid"
                  checked={formData.paid === false}
                  onChange={() => setFormData({ ...formData, paid: false })}
                  className="w-4 h-4 text-teal-600 border-gray-300 focus:ring-teal-500"
                />
                <span className="ml-2 text-sm text-gray-700">Unpaid Leave</span>
              </label>
            </div>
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
              {submitting ? 'Creating...' : 'Create Leave Type'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}