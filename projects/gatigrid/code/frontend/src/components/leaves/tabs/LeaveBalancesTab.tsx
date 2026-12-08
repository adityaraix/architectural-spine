import React, { useState, useEffect } from 'react';
import { TrendingUp, Calendar, ArrowRight, Info } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveBalance {
  id: string;
  balance: number;
  carriedForward: number;
  year: number;
  leaveType: {
    id: string;
    name: string;
    code: string;
    paid: boolean;
    colorCode?: string;
    description?: string;
  };
}

export function LeaveBalancesTab() {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    loadBalances();
  }, [selectedYear]);

  const loadBalances = async () => {
    try {
      setLoading(true);
      const response = await leaveApi.getMyBalances(selectedYear);
      setBalances(response.data);
    } catch (error) {
      console.error('Failed to load balances:', error);
      toast.error('Failed to load leave balances');
    } finally {
      setLoading(false);
    }
  };

  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - 1 + i);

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
          <h2 className="text-xl font-semibold text-gray-900">Leave Balances</h2>
          <p className="text-sm text-gray-600 mt-1">View your leave balance details and history</p>
        </div>
        
        {/* Year Selector */}
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
        >
          {years.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-900">
          <p className="font-medium mb-1">Understanding Your Leave Balance</p>
          <p className="text-blue-700">
            Your balance includes carried forward leaves from the previous year (if applicable) plus your annual quota. 
            Pending leave requests are deducted from your available balance.
          </p>
        </div>
      </div>

      {/* Balance Cards */}
      {balances.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leave balances found</h3>
          <p className="text-gray-600">
            Leave balances for {selectedYear} haven't been initialized yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {balances.map((balance) => (
            <div
              key={balance.id}
              className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-lg transition-shadow"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg"
                    style={{ backgroundColor: balance.leaveType.colorCode || '#6B7280' }}
                  >
                    {balance.leaveType.code}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {balance.leaveType.name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {balance.leaveType.paid ? 'Paid Leave' : 'Unpaid Leave'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              {balance.leaveType.description && (
                <p className="text-sm text-gray-600 mb-4">
                  {balance.leaveType.description}
                </p>
              )}

              {/* Balance Display */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Available Balance</span>
                  <span className="text-3xl font-bold text-gray-900">
                    {balance.balance}
                  </span>
                </div>
                <div className="text-xs text-gray-500">days remaining</div>
              </div>

              {/* Carry Forward Info */}
              {balance.carriedForward > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-700">
                      <ArrowRight className="h-4 w-4" />
                      <span className="text-sm font-medium">Carried Forward</span>
                    </div>
                    <span className="text-sm font-bold text-blue-900">
                      {balance.carriedForward} days
                    </span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">
                    From previous year
                  </p>
                </div>
              )}

              {/* Balance Breakdown */}
              <div className="space-y-2 pt-4 border-t border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Year</span>
                  <span className="font-medium text-gray-900">{balance.year}</span>
                </div>
                {balance.carriedForward > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Opening Balance</span>
                    <span className="font-medium text-gray-900">
                      {balance.balance + balance.carriedForward} days
                    </span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Balance Usage</span>
                  <span>{balance.balance > 0 ? 'Available' : 'Exhausted'}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (balance.balance / (balance.balance + balance.carriedForward || 1)) * 100)}%`,
                      backgroundColor: balance.leaveType.colorCode || '#6B7280'
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Section */}
      {balances.length > 0 && (
        <div className="bg-gradient-to-r from-teal-50 to-indigo-50 rounded-xl p-6 border border-teal-200">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-teal-600" />
            Balance Summary for {selectedYear}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-600">Total Available</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">
                {balances.reduce((sum, b) => sum + b.balance, 0)} days
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Carried Forward</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">
                {balances.reduce((sum, b) => sum + b.carriedForward, 0)} days
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Leave Types</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">
                {balances.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
