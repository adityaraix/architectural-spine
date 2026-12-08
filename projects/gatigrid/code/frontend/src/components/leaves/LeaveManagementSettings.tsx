import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Calendar, Settings } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { CreateLeaveTypeDialog } from './CreateLeaveTypeDialog';
import { CreateLeavePolicyDialog } from './CreateLeavePolicyDialog';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
  policies: Array<{
    id: string;
    monthlyQuota: number;
    yearlyQuota: number;
    carryForward: boolean;
    carryForwardMax: number;
    effectiveFrom: string;
    effectiveTo?: string;
  }>;
}

interface LeavePolicy {
  id: string;
  monthlyQuota: number;
  yearlyQuota: number;
  carryForward: boolean;
  carryForwardMax: number;
  effectiveFrom: string;
  effectiveTo?: string;
  leaveType: {
    name: string;
    code: string;
  };
}

export function LeaveManagementSettings() {
  const { user } = useAuth();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [policies, setPolicies] = useState<LeavePolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateTypeDialog, setShowCreateTypeDialog] = useState(false);
  const [showCreatePolicyDialog, setShowCreatePolicyDialog] = useState(false);

  // Only show for HR/Admin roles
  if (!user || (user.role !== 'HR' && user.role !== 'ADMIN')) {
    return null;
  }

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [typesRes, policiesRes] = await Promise.all([
        leaveApi.getLeaveTypes(),
        leaveApi.getLeavePolicies()
      ]);
      
      setLeaveTypes(typesRes.data);
      setPolicies(policiesRes.data);
    } catch (error) {
      console.error('Failed to load leave management data:', error);
      toast.error('Failed to load leave management data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTypeSuccess = () => {
    setShowCreateTypeDialog(false);
    loadData();
    toast.success('Leave type created successfully');
  };

  const handleCreatePolicySuccess = () => {
    setShowCreatePolicyDialog(false);
    loadData();
    toast.success('Leave policy created successfully');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Leave Types Section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-teal-600" />
              <h3 className="text-lg font-semibold text-gray-900">Leave Types</h3>
            </div>
            <button
              onClick={() => setShowCreateTypeDialog(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
            >
              <Plus className="h-4 w-4" />
              Add Leave Type
            </button>
          </div>
        </div>
        
        <div className="p-6">
          {leaveTypes.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">No leave types configured</h4>
              <p className="text-gray-600 mb-4">Create your first leave type to get started.</p>
              <button
                onClick={() => setShowCreateTypeDialog(true)}
                className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
              >
                Create Leave Type
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {leaveTypes.map((type) => (
                <div
                  key={type.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">{type.name}</h4>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                      {type.code}
                    </span>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">Type:</span>
                      <span className={`font-medium ${type.paid ? 'text-green-600' : 'text-orange-600'}`}>
                        {type.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">Policies:</span>
                      <span className="font-medium text-gray-900">
                        {type.policies.length} active
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Leave Policies Section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Settings className="h-5 w-5 text-teal-600" />
              <h3 className="text-lg font-semibold text-gray-900">Leave Policies</h3>
            </div>
            <button
              onClick={() => setShowCreatePolicyDialog(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
            >
              <Plus className="h-4 w-4" />
              Add Policy
            </button>
          </div>
        </div>
        
        <div className="p-6">
          {policies.length === 0 ? (
            <div className="text-center py-8">
              <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">No leave policies configured</h4>
              <p className="text-gray-600 mb-4">Create policies to define leave quotas and rules.</p>
              <button
                onClick={() => setShowCreatePolicyDialog(true)}
                className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
              >
                Create Policy
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {policies.map((policy) => (
                <div
                  key={policy.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">
                      {policy.leaveType.name} ({policy.leaveType.code})
                    </h4>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-100 text-green-800">
                      Active
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Monthly Quota:</span>
                      <div className="font-medium text-gray-900">{policy.monthlyQuota} days</div>
                    </div>
                    
                    <div>
                      <span className="text-gray-500">Yearly Quota:</span>
                      <div className="font-medium text-gray-900">{policy.yearlyQuota} days</div>
                    </div>
                    
                    <div>
                      <span className="text-gray-500">Carry Forward:</span>
                      <div className={`font-medium ${policy.carryForward ? 'text-green-600' : 'text-red-600'}`}>
                        {policy.carryForward ? `Yes (${policy.carryForwardMax} max)` : 'No'}
                      </div>
                    </div>
                    
                    <div>
                      <span className="text-gray-500">Effective From:</span>
                      <div className="font-medium text-gray-900">
                        {new Date(policy.effectiveFrom).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      {showCreateTypeDialog && (
        <CreateLeaveTypeDialog
          onClose={() => setShowCreateTypeDialog(false)}
          onSuccess={handleCreateTypeSuccess}
        />
      )}

      {showCreatePolicyDialog && (
        <CreateLeavePolicyDialog
          leaveTypes={leaveTypes}
          onClose={() => setShowCreatePolicyDialog(false)}
          onSuccess={handleCreatePolicySuccess}
        />
      )}
    </div>
  );
}