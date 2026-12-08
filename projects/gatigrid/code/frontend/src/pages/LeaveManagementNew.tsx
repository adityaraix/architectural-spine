import React, { useState, useEffect } from 'react';
import { Calendar, Users, Settings, TrendingUp, Plus, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

// Tab Components
import { MyLeavesTab } from '@/components/leaves/tabs/MyLeavesTab';
import { LeaveBalancesTab } from '@/components/leaves/tabs/LeaveBalancesTab';
import { LeaveTypesTab } from '@/components/leaves/tabs/LeaveTypesTab';
import { LeavePoliciesTab } from '@/components/leaves/tabs/LeavePoliciesTab';
import { CarryForwardTab } from '@/components/leaves/tabs/CarryForwardTab';

type TabType = 'my-leaves' | 'balances' | 'types' | 'policies' | 'carry-forward';

export default function LeaveManagementNew() {
  const { user, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('my-leaves');
  const [loading, setLoading] = useState(false);

  const isHROrAdmin = hasRole('HR', 'ADMIN');

  const tabs = [
    {
      id: 'my-leaves' as TabType,
      label: 'My Leaves',
      icon: Calendar,
      roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'],
    },
    {
      id: 'balances' as TabType,
      label: 'Leave Balances',
      icon: TrendingUp,
      roles: ['EMPLOYEE', 'MANAGER', 'HR', 'ADMIN'],
    },
    {
      id: 'types' as TabType,
      label: 'Leave Types',
      icon: FileText,
      roles: ['HR', 'ADMIN'],
    },
    {
      id: 'policies' as TabType,
      label: 'Leave Policies',
      icon: Settings,
      roles: ['HR', 'ADMIN'],
    },
    {
      id: 'carry-forward' as TabType,
      label: 'Carry Forward',
      icon: Users,
      roles: ['HR', 'ADMIN'],
    },
  ];

  const visibleTabs = tabs.filter(tab => 
    tab.roles.some(role => hasRole(role as any))
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'my-leaves':
        return <MyLeavesTab />;
      case 'balances':
        return <LeaveBalancesTab />;
      case 'types':
        return <LeaveTypesTab />;
      case 'policies':
        return <LeavePoliciesTab />;
      case 'carry-forward':
        return <CarryForwardTab />;
      default:
        return <MyLeavesTab />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
          <p className="text-gray-600 mt-1">
            {isHROrAdmin 
              ? 'Manage company-wide leave settings and employee requests'
              : 'View and manage your leave requests and balances'
            }
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg mb-6">
          <div className="flex overflow-x-auto">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'text-teal-600 border-b-2 border-teal-600 bg-teal-50/50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg p-6">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
