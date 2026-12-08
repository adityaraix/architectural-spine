import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Clock, CheckCircle, XCircle, AlertCircle, Ban } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { EnhancedApplyLeaveDialog } from '@/components/leaves/EnhancedApplyLeaveDialog';
import { LeaveBalanceCard } from '@/components/leaves/LeaveBalanceCard';
import { LeaveDetailsDialog } from '@/components/leaves/LeaveDetailsDialog';
import { toast } from 'sonner';

interface LeaveBalance {
  id: string;
  balance: number;
  used: number;
  pending: number;
  carriedForward: number;
  year: number;
  leaveType: {
    id: string;
    name: string;
    code: string;
    paid: boolean;
    colorCode?: string;
  };
}

interface LeaveRequest {
  id: string;
  fromDate: string;
  toDate: string;
  days: number;
  halfDayType: 'NONE' | 'FIRST_HALF' | 'SECOND_HALF';
  reason?: string;
  attachmentUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  createdAt: string;
  leaveType: {
    name: string;
    code: string;
  };
  approvals: Array<{
    level: number;
    status: string;
    actedAt?: string;
    approver: {
      user: {
        firstName: string;
        lastName: string;
      };
    };
  }>;
}

export function Leaves() {
  const { user } = useAuth();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [balancesRes, requestsRes] = await Promise.all([
        leaveApi.getMyBalances(),
        leaveApi.getMyLeaves()
      ]);
      
      setBalances(balancesRes.data);
      setRequests(requestsRes.data);
    } catch (error) {
      console.error('Failed to load leave data:', error);
      toast.error('Failed to load leave data');
    } finally {
      setLoading(false);
    }
  };

  const handleApplySuccess = () => {
    setShowApplyDialog(false);
    loadData();
    toast.success('Leave application submitted successfully');
  };

  const handleCancelLeave = async (requestId: string) => {
    try {
      await leaveApi.cancelLeave(requestId);
      loadData();
      toast.success('Leave request cancelled successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel leave request');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'APPROVED':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'CANCELLED':
        return <Ban className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'APPROVED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'CANCELLED':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const canCancelRequest = (request: LeaveRequest) => {
    if (request.status !== 'PENDING' && request.status !== 'APPROVED') return false;
    
    const fromDate = new Date(request.fromDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return fromDate > today;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
              ))}
            </div>
            <div className="h-96 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
            <p className="text-gray-600 mt-1">Manage your leave requests and balances</p>
          </div>
          <button
            onClick={() => setShowApplyDialog(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Plus className="h-5 w-5" />
            Apply for Leave
          </button>
        </div>

        {/* Leave Balances */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {balances.map((balance) => (
            <LeaveBalanceCard
              key={balance.id}
              balance={balance.balance}
              used={balance.used}
              pending={balance.pending}
              carriedForward={balance.carriedForward}
              leaveType={balance.leaveType}
              year={balance.year}
            />
          ))}
        </div>

        {/* Leave Requests */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">My Leave Requests</h2>
          </div>
          
          <div className="p-6">
            {requests.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No leave requests</h3>
                <p className="text-gray-600 mb-4">You haven't applied for any leave yet.</p>
                <button
                  onClick={() => setShowApplyDialog(true)}
                  className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
                >
                  Apply for Leave
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedRequest(request)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(request.status)}
                        <h3 className="font-medium text-gray-900">
                          {request.leaveType.name}
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(request.status)}`}>
                          {request.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {canCancelRequest(request) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelLeave(request.id);
                            }}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Duration:</span>
                        <div className="font-medium">
                          {new Date(request.fromDate).toLocaleDateString()} - {new Date(request.toDate).toLocaleDateString()}
                        </div>
                        <div className="text-gray-600">
                          {request.days} days
                          {request.halfDayType !== 'NONE' && (
                            <span className="ml-1 text-xs">
                              ({request.halfDayType === 'FIRST_HALF' ? 'First Half' : 'Second Half'})
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div>
                        <span className="text-gray-500">Applied on:</span>
                        <div className="font-medium">
                          {new Date(request.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      
                      <div>
                        <span className="text-gray-500">Approval Status:</span>
                        <div className="font-medium">
                          {request.approvals.filter(a => a.status === 'APPROVED').length} / {request.approvals.length} approved
                        </div>
                      </div>
                    </div>
                    
                    {request.reason && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <span className="text-gray-500 text-sm">Reason:</span>
                        <p className="text-gray-900 text-sm mt-1">{request.reason}</p>
                      </div>
                    )}
                    
                    {request.attachmentUrl && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <span className="text-gray-500 text-sm">Attachment:</span>
                        <a
                          href={request.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal-600 hover:text-teal-700 text-sm mt-1 inline-block"
                        >
                          View Document
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialogs */}
      {showApplyDialog && (
        <EnhancedApplyLeaveDialog
          onClose={() => setShowApplyDialog(false)}
          onSuccess={handleApplySuccess}
        />
      )}

      {selectedRequest && (
        <LeaveDetailsDialog
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
        />
      )}
    </div>
  );
}

export default Leaves;