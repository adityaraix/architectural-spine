import React, { useState, useEffect } from 'react';
import { Calendar, Save, Info, CheckCircle } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

export function CarryForwardTab() {
  const [executionDate, setExecutionDate] = useState('01-01'); // MM-DD format
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await leaveApi.getCarryForwardSettings();
      setExecutionDate(response.data.executionDate || '01-01');
    } catch (error) {
      console.error('Failed to load settings:', error);
      toast.error('Failed to load carry forward settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await leaveApi.saveCarryForwardSettings(executionDate);
      toast.success('Carry forward date saved successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const months = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ];

  const days = Array.from({ length: 31 }, (_, i) => {
    const day = (i + 1).toString().padStart(2, '0');
    return { value: day, label: day };
  });

  const [month, day] = executionDate.split('-');

  const handleMonthChange = (newMonth: string) => {
    setExecutionDate(`${newMonth}-${day}`);
  };

  const handleDayChange = (newDay: string) => {
    setExecutionDate(`${month}-${newDay}`);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-32 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Carry Forward Settings</h2>
        <p className="text-sm text-gray-600 mt-1">Configure automatic year-end leave balance carry forward</p>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-900">
          <p className="font-medium mb-1">Automatic Carry Forward</p>
          <p className="text-blue-700">
            Set the date when leave balances should automatically carry forward to the next year. 
            The system will execute the carry forward process on this date every year based on your leave policies.
          </p>
        </div>
      </div>

      {/* Date Selection */}
      <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-teal-600" />
          Carry Forward Execution Date
        </h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Month
              </label>
              <select
                value={month}
                onChange={(e) => handleMonthChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent text-lg"
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Day
              </label>
              <select
                value={day}
                onChange={(e) => handleDayChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent text-lg"
              >
                {days.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-gradient-to-r from-teal-50 to-indigo-50 rounded-lg p-4 border border-teal-200">
            <div className="text-sm text-gray-700 mb-1">Carry forward will execute on:</div>
            <div className="text-2xl font-bold text-gray-900">
              {months.find(m => m.value === month)?.label} {day}
            </div>
            <div className="text-xs text-gray-600 mt-1">Every year</div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Save Carry Forward Date
              </>
            )}
          </button>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-white rounded-xl border-2 border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-teal-600" />
          How Automatic Carry Forward Works
        </h3>
        
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center font-bold text-sm">
              1
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Scheduled Execution</h4>
              <p className="text-sm text-gray-600">
                On the date you set, the system automatically checks all employee leave balances and executes the carry forward process.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center font-bold text-sm">
              2
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Policy-Based Calculation</h4>
              <p className="text-sm text-gray-600">
                For each leave type, the system calculates eligible carry forward amounts based on the policy's maximum carry forward limit.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center font-bold text-sm">
              3
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">New Year Balances</h4>
              <p className="text-sm text-gray-600">
                New leave balances are created for the next year with the carried forward amount plus the new year's quota.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center font-bold text-sm">
              4
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Audit Trail</h4>
              <p className="text-sm text-gray-600">
                All carry forward transactions are logged for audit purposes, including the amount carried forward for each employee and leave type.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Example */}
      <div className="bg-gradient-to-r from-teal-50 to-indigo-50 rounded-xl p-6 border border-teal-200">
        <h3 className="font-semibold text-gray-900 mb-4">Example Calculation</h3>
        
        <div className="bg-white rounded-lg p-4 space-y-3">
          <div className="flex justify-between items-center pb-3 border-b border-gray-200">
            <span className="text-sm text-gray-600">Leave Type</span>
            <span className="font-medium text-gray-900">Annual Leave</span>
          </div>
          
          <div className="flex justify-between items-center pb-3 border-b border-gray-200">
            <span className="text-sm text-gray-600">Current Year Balance</span>
            <span className="font-medium text-gray-900">8 days</span>
          </div>
          
          <div className="flex justify-between items-center pb-3 border-b border-gray-200">
            <span className="text-sm text-gray-600">Policy Max Carry Forward</span>
            <span className="font-medium text-gray-900">5 days</span>
          </div>
          
          <div className="flex justify-between items-center pb-3 border-b border-gray-200">
            <span className="text-sm text-gray-600">Eligible Carry Forward</span>
            <span className="font-bold text-teal-600">5 days</span>
          </div>
          
          <div className="flex justify-between items-center pb-3 border-b border-gray-200">
            <span className="text-sm text-gray-600">Next Year Quota</span>
            <span className="font-medium text-gray-900">20 days</span>
          </div>
          
          <div className="flex justify-between items-center pt-2">
            <span className="text-sm font-medium text-gray-900">Next Year Opening Balance</span>
            <span className="text-xl font-bold text-indigo-600">25 days</span>
          </div>
        </div>

        <p className="text-xs text-gray-600 mt-4">
          * If current balance (8 days) exceeds max carry forward (5 days), only 5 days will be carried forward. 
          The remaining 3 days will be forfeited.
        </p>
      </div>
    </div>
  );
}
