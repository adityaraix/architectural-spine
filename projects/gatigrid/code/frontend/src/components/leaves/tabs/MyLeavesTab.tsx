import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Clock, CheckCircle, XCircle, AlertCircle, Ban, Eye } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { EnhancedApplyLeaveDialog } from '../EnhancedApplyLeaveDialog';
import { LeaveDetailsDialog } from '../LeaveDetailsDialog';
import { toast } from 'sonner';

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
    colorCode?: string;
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

export function MyLeavesTab() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await leaveApi.getMyLeaves();
      setRequests(response.data);
    } catch (error) {
      console.error('Failed to load leave requests:', error);
      toast.error('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApplySuccess = () => {
    setShowApplyDialog(false);
    loadRequests();
    toast.success('Leave application submitted successfully');
  };

  const handleCancelLeave = async (requestId: string) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;
    
    try {
      await leaveApi.cancelLeave(requestId);
      loadRequests();
      toast.success('Leave request cancelled successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel leave request');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'APPROVED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'CANCELLED':
        return <Ban className="h-5 w-5 text-gray-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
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

  const filteredRequests = filterStatus === 'ALL' 
    ? requests 
    : requests.filter(r => r.status === filterStatus);

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'PENDING').length,
    approved: requests.filter(r => r.status === 'APPROVED').length,
    rejected: requests.filter(r => r.status === 'REJECTED').length,
  };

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
      {/* Header with Apply Button */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">My Leave Requests</h2>
          <p className="text-sm text-gray-600 mt-1">View and manage your leave applications</p>
        </div>
        <button
          onClick={() => setShowApplyDialog(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-teal-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          <Plus className="h-5 w-5" />
          Apply for Leave
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="text-sm text-gray-600">Total Requests</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
          <div className="text-sm text-yellow-700">Pending</div>
          <div className="text-2xl font-bold text-yellow-900 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="text-sm text-green-700">Approved</div>
          <div className="text-2xl font-bold text-green-900 mt-1">{stats.approved}</div>
        </div>
        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
          <div className="text-sm text-red-700">Rejected</div>
          <div className="text-2xl font-bold text-red-900 mt-1">{stats.rejected}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map(status => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 font-medium transition-colors ${
              filterStatus === status
                ? 'text-teal-600 border-b-2 border-teal-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {status.charAt(0) + status.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Leave Requests List */}
      {filteredRequests.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {filterStatus === 'ALL' ? 'No leave requests' : `No ${filterStatus.toLowerCase()} requests`}
          </h3>
          <p className="text-gray-600 mb-4">
            {filterStatus === 'ALL' 
              ? "You haven't applied for any leave yet."
              : `You don't have any ${filterStatus.toLowerCase()} leave requests.`
            }
          </p>
          {filterStatus === 'ALL' && (
            <button
              onClick={() => setShowApplyDialog(true)}
              className="bg-gradient-to-r from-teal-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-teal-700 hover:to-indigo-700 transition-all duration-200"
            >
              Apply for Leave
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <div
              key={request.id}
              className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow bg-white"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-1 h-12 rounded-full"
                    style={{ backgroundColor: request.leaveType.colorCode || '#6B7280' }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(request.status)}
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {request.leaveType.name}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(request.status)}`}>
                        {request.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {new Date(request.fromDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' '}-{' '}
                      {new Date(request.toDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' '}• {request.days} day{request.days !== 1 ? 's' : ''}
                      {request.halfDayType !== 'NONE' && (
                        <span className="ml-1 text-xs">
                          ({request.halfDayType === 'FIRST_HALF' ? 'First Half' : 'Second Half'})
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedRequest(request)}
                    className="flex items-center gap-1 text-teal-600 hover:text-teal-700 text-sm font-medium px-3 py-1 rounded-lg hover:bg-teal-50 transition-colors"
                  >
                    <Eye className="h-4 w-4" />
                    View Details
                  </button>
                  {canCancelRequest(request) && (
                    <button
                      onClick={() => handleCancelLeave(request.id)}
                      className="text-red-600 hover:text-red-700 text-sm font-medium px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {/* Approval Progress */}
              {request.approvals.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                    <Clock className="h-4 w-4" />
                    <span>Approval Progress: {request.approvals.filter(a => a.status === 'APPROVED').length} / {request.approvals.length}</span>
                  </div>
                  <div className="flex gap-2">
                    {request.approvals.map((approval, idx) => (
                      <div
                        key={idx}
                        className={`flex-1 h-2 rounded-full ${
                          approval.status === 'APPROVED'
                            ? 'bg-green-500'
                            : approval.status === 'REJECTED'
                            ? 'bg-red-500'
                            : 'bg-gray-200'
                        }`}
                        title={`Level ${approval.level}: ${approval.approver.user.firstName} ${approval.approver.user.lastName} - ${approval.status}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {request.reason && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <span className="text-sm text-gray-600">Reason:</span>
                  <p className="text-sm text-gray-900 mt-1">{request.reason}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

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
