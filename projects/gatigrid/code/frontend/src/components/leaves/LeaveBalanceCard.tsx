import React from 'react';
import { Calendar, TrendingUp } from 'lucide-react';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
  colorCode?: string;
}

interface LeaveBalanceCardProps {
  balance: number;
  used: number;
  pending: number;
  carriedForward: number;
  leaveType: LeaveType;
  year: number;
}

export function LeaveBalanceCard({
  balance,
  used,
  pending,
  carriedForward,
  leaveType,
  year
}: LeaveBalanceCardProps) {
  const total = balance + used + pending;
  const available = balance;
  const usedPercentage = total > 0 ? (used / total) * 100 : 0;
  const pendingPercentage = total > 0 ? (pending / total) * 100 : 0;
  const availablePercentage = total > 0 ? (available / total) * 100 : 0;

  // Use colorCode from backend or fallback to default colors
  const getColor = () => {
    if (leaveType.colorCode) return leaveType.colorCode;
    // Default color based on leave type code
    const colorMap: Record<string, string> = {
      'AL': '#10b981', // green
      'SL': '#f59e0b', // amber
      'CL': '#3b82f6', // blue
      'ML': '#ec4899', // pink
      'PL': '#8b5cf6', // purple
    };
    return colorMap[leaveType.code] || '#6366f1'; // indigo as default
  };

  const color = getColor();

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/20 shadow-lg hover:shadow-xl transition-all duration-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">{leaveType.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-600">
              {leaveType.code}
            </span>
            <span className="text-xs text-gray-500">
              {leaveType.paid ? 'Paid' : 'Unpaid'}
            </span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
          <Calendar className="h-6 w-6" style={{ color }} />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-600">Usage</span>
          <span className="font-medium text-gray-900">
            {used + pending} / {total} days
          </span>
        </div>
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden flex">
          {usedPercentage > 0 && (
            <div
              className="h-full transition-all duration-300"
              style={{ 
                width: `${usedPercentage}%`,
                backgroundColor: color
              }}
              title={`Used: ${used} days`}
            />
          )}
          {pendingPercentage > 0 && (
            <div
              className="h-full bg-yellow-400 transition-all duration-300"
              style={{ width: `${pendingPercentage}%` }}
              title={`Pending: ${pending} days`}
            />
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Available</div>
          <div className="text-lg font-bold" style={{ color }}>
            {available}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1">Used</div>
          <div className="text-lg font-bold text-gray-900">{used}</div>
        </div>
        {pending > 0 && (
          <div className="bg-yellow-50 rounded-lg p-3">
            <div className="text-xs text-yellow-700 mb-1">Pending</div>
            <div className="text-lg font-bold text-yellow-600">{pending}</div>
          </div>
        )}
        {carriedForward > 0 && (
          <div className="bg-blue-50 rounded-lg p-3">
            <div className="text-xs text-blue-700 mb-1 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Carried Forward
            </div>
            <div className="text-lg font-bold text-blue-600">{carriedForward}</div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-gray-200 text-xs text-gray-500">
        Year: {year}
      </div>
    </div>
  );
}
