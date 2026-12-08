import React, { useState, useEffect } from 'react';
import { X, Calendar, AlertCircle, Upload, Clock, Info } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
  description?: string;
  colorCode?: string;
}

interface LeaveBalance {
  id: string;
  balance: number;
  carriedForward: number;
  leaveType: LeaveType;
}

interface LeaveDaysPreview {
  totalDays: number;
  businessDays: number;
  businessDaysExcludingHolidays: number;
  weekendDays: number;
  holidayDays: number;
  leaveDeduction: number;
  holidays: Array<{ name: string; date: string }>;
}

interface EnhancedApplyLeaveDialogProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function EnhancedApplyLeaveDialog({ onClose, onSuccess }: EnhancedApplyLeaveDialogProps) {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<LeaveDaysPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  
  const [formData, setFormData] = useState({
    leaveTypeId: '',
    fromDate: '',
    toDate: '',
    halfDayType: 'NONE' as 'NONE' | 'FIRST_HALF' | 'SECOND_HALF',
    reason: '',
    attachmentUrl: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (formData.fromDate && formData.toDate) {
      loadPreview();
    } else {
      setPreview(null);
    }
  }, [formData.fromDate, formData.toDate]);

  const loadData = async () => {
    try {
      const [typesRes, balancesRes] = await Promise.all([
        leaveApi.getLeaveTypes(),
        leaveApi.getMyBalances()
      ]);
      
      setLeaveTypes(typesRes.data);
      setBalances(balancesRes.data);
    } catch (error) {
      console.error('Failed to load leave data:', error);
      toast.error('Failed to load leave data');
    } finally {
      setLoading(false);
    }
  };

  const loadPreview = async () => {
    try {
      setLoadingPreview(true);
      const response = await leaveApi.calculateLeaveDays(formData.fromDate, formData.toDate);
      setPreview(response.data);
    } catch (error) {
      console.error('Failed to load preview:', error);
    } finally {
      setLoadingPreview(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.leaveTypeId) {
      newErrors.leaveTypeId = 'Please select a leave type';
    }

    if (!formData.fromDate) {
      newErrors.fromDate = 'Please select start date';
    }

    if (!formData.toDate) {
      newErrors.toDate = 'Please select end date';
    }

    if (formData.fromDate && formData.toDate) {
      const fromDate = new Date(formData.fromDate);
      const toDate = new Date(formData.toDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (fromDate < today) {
        newErrors.fromDate = 'Start date cannot be in the past';
      }

      if (fromDate > toDate) {
        newErrors.toDate = 'End date must be after start date';
      }

      // Half-day validation
      if (formData.halfDayType !== 'NONE') {
        if (fromDate.toDateString() !== toDate.toDateString()) {
          newErrors.halfDayType = 'Half-day leave can only be applied for a single day';
        }
      }

      // Check balance
      if (formData.leaveTypeId && preview) {
        const balance = balances.find(b => b.leaveType.id === formData.leaveTypeId);
        if (balance) {
          const requiredDays = formData.halfDayType !== 'NONE' ? 0.5 : preview.leaveDeduction;
          if (requiredDays > balance.balance) {
            newErrors.general = `Insufficient balance. Required: ${requiredDays} days, Available: ${balance.balance} days`;
          }
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await leaveApi.applyLeave({
        ...formData,
        halfDayType: formData.halfDayType,
        attachmentUrl: formData.attachmentUrl || undefined
      });
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit leave application');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBalance = balances.find(b => b.leaveType.id === formData.leaveTypeId);
  const selectedLeaveType = leaveTypes.find(t => t.id === formData.leaveTypeId);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Apply for Leave</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {loading ? (
          <div className="p-6">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i}>
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {errors.general && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <span className="text-red-700 text-sm">{errors.general}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Leave Type with Balance */}
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Leave Type *
                  </label>
                  {selectedBalance && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-teal-50 px-3 py-1 rounded-lg border border-teal-200">
                        <span className="text-sm text-gray-600">Balance:</span>
                        <span className="text-lg font-bold text-teal-700">{selectedBalance.balance}</span>
                        <span className="text-sm text-gray-600">days</span>
                      </div>
                      <div className="group relative">
                        <Info className="h-4 w-4 text-gray-400 cursor-help" />
                        <div className="absolute right-0 top-6 w-64 bg-gray-900 text-white text-xs rounded-lg p-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                          <p className="mb-1">Your current leave balance for {selectedLeaveType?.name}</p>
                          {selectedBalance.carriedForward > 0 && (
                            <p className="text-gray-300">Includes {selectedBalance.carriedForward} days carried forward from previous year</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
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
                      {type.name} ({type.code}) {type.paid ? '- Paid' : '- Unpaid'}
                    </option>
                  ))}
                </select>
                {errors.leaveTypeId && (
                  <p className="text-red-600 text-sm mt-1">{errors.leaveTypeId}</p>
                )}
                {selectedLeaveType?.description && (
                  <p className="text-gray-600 text-sm mt-1">{selectedLeaveType.description}</p>
                )}
              </div>

              {/* From Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  From Date *
                </label>
                <input
                  type="date"
                  value={formData.fromDate}
                  onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    errors.fromDate ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {errors.fromDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.fromDate}</p>
                )}
              </div>

              {/* To Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  To Date *
                </label>
                <input
                  type="date"
                  value={formData.toDate}
                  onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                  min={formData.fromDate || new Date().toISOString().split('T')[0]}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    errors.toDate ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {errors.toDate && (
                  <p className="text-red-600 text-sm mt-1">{errors.toDate}</p>
                )}
              </div>

              {/* Half Day Selection */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Half Day Option
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="halfDayType"
                      value="NONE"
                      checked={formData.halfDayType === 'NONE'}
                      onChange={(e) => setFormData({ ...formData, halfDayType: e.target.value as any })}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700">Full Day</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="halfDayType"
                      value="FIRST_HALF"
                      checked={formData.halfDayType === 'FIRST_HALF'}
                      onChange={(e) => setFormData({ ...formData, halfDayType: e.target.value as any })}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700">First Half</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="halfDayType"
                      value="SECOND_HALF"
                      checked={formData.halfDayType === 'SECOND_HALF'}
                      onChange={(e) => setFormData({ ...formData, halfDayType: e.target.value as any })}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700">Second Half</span>
                  </label>
                </div>
                {errors.halfDayType && (
                  <p className="text-red-600 text-sm mt-1">{errors.halfDayType}</p>
                )}
              </div>

              {/* Leave Preview */}
              {preview && (
                <div className="md:col-span-2 bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2 text-gray-700 font-medium">
                    <Info className="h-4 w-4" />
                    <span>Leave Duration Summary</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Total Days:</span>
                      <div className="font-medium text-gray-900">{preview.totalDays}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Business Days:</span>
                      <div className="font-medium text-gray-900">{preview.businessDays}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Weekends:</span>
                      <div className="font-medium text-gray-900">{preview.weekendDays}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Holidays:</span>
                      <div className="font-medium text-gray-900">{preview.holidayDays}</div>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-gray-300">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700 font-medium">Leave Deduction:</span>
                      <span className="text-lg font-bold text-teal-600">
                        {formData.halfDayType !== 'NONE' ? '0.5' : preview.leaveDeduction} days
                      </span>
                    </div>
                  </div>
                  {preview.holidays.length > 0 && (
                    <div className="pt-3 border-t border-gray-300">
                      <span className="text-gray-500 text-sm">Holidays in range:</span>
                      <div className="mt-1 space-y-1">
                        {preview.holidays.map((holiday, idx) => (
                          <div key={idx} className="text-sm text-gray-700">
                            • {holiday.name} ({new Date(holiday.date).toLocaleDateString()})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Reason */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason (Optional)
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
                  placeholder="Enter reason for leave..."
                />
              </div>

              {/* Attachment URL */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attachment URL (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <Upload className="h-5 w-5 text-gray-400" />
                  <input
                    type="url"
                    value={formData.attachmentUrl}
                    onChange={(e) => setFormData({ ...formData, attachmentUrl: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="https://example.com/document.pdf"
                  />
                </div>
                <p className="text-gray-500 text-xs mt-1">
                  Provide a URL to any supporting document (medical certificate, etc.)
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || loadingPreview}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
