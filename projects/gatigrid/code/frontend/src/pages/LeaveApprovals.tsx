import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, User, Calendar, MessageSquare } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface PendingApproval {
  id: string;
  employee: {
    name: string;
    email: string;
  };
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  halfDayType: 'NONE' | 'FIRST_HALF' | 'SECOND_HALF';
  reason?: string;
  attachmentUrl?: string;
  appliedAt: string;
  approvalLevel: number;
}

export function LeaveApprovals() {
  const { user } = useAuth();
  const [approvals, setApprovals] = useState<PendingApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const response = await leaveApi.getPendingApprovals();
      setApprovals(response.data);
    } catch (error) {
      console.error('Failed to load pending approvals:', error);
      toast.error('Failed to load pending approvals');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    try {
      setProcessingId(requestId);
      await leaveApi.approveLeave(requestId);
      toast.success('Leave request approved successfully');
      loadApprovals();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve leave request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (requestId: string) => {
    const note = prompt('Please provide a reason for rejection (optional):');
    
    try {
      setProcessingId(requestId);
      await leaveApi.rejectLeave(requestId, note || undefined);
      toast.success('Leave request rejected successfully');
      loadApprovals();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject leave request');
    } finally {
      setProcessingId(null);
    }
  };

  const getLevelName = (level: number) => {
    switch (level) {
      case 1:
        return 'Manager Approval';
      case 2:
        return 'HR Approval';
      case 3:
        return 'Admin Approval';
      default:
        return `Level ${level} Approval`;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Leave Approvals</h1>
          <p className="text-gray-600 mt-1">Review and approve pending leave requests</p>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Pending Approvals ({approvals.length})
              </h2>
              <button
                onClick={loadApprovals}
                className="text-teal-600 hover:text-teal-700 font-medium text-sm"
              >
                Refresh
              </button>
            </div>
          </div>
          
          <div className="p-6">
            {approvals.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No pending approvals</h3>
                <p className="text-gray-600">All leave requests have been processed.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {approvals.map((approval) => (
                  <div
                    key={approval.id}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-indigo-500 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{approval.employee.name}</h3>
                          <p className="text-sm text-gray-600">{approval.employee.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
                          {getLevelName(approval.approvalLevel)}
                        </span>
                      </div>
                    </div>

                    {/* Leave Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <div>
                          <span className="text-sm text-gray-500">Leave Type:</span>
                          <div className="font-medium text-gray-900">{approval.leaveType}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <div>
                          <span className="text-sm text-gray-500">Duration:</span>
                          <div className="font-medium text-gray-900">
                            {new Date(approval.fromDate).toLocaleDateString()} - {new Date(approval.toDate).toLocaleDateString()}
                          </div>
                          <div className="text-sm text-gray-600">
                            {approval.days} days
                            {approval.halfDayType !== 'NONE' && (
                              <span className="ml-1 text-xs">
                                ({approval.halfDayType === 'FIRST_HALF' ? 'First Half' : 'Second Half'})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <div>
                          <span className="text-sm text-gray-500">Applied on:</span>
                          <div className="font-medium text-gray-900">
                            {new Date(approval.appliedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Reason */}
                    {approval.reason && (
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="h-4 w-4 text-gray-500 mt-0.5" />
                          <div>
                            <span className="text-sm text-gray-500">Reason:</span>
                            <p className="text-gray-900 mt-1">{approval.reason}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Attachment */}
                    {approval.attachmentUrl && (
                      <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="h-4 w-4 text-blue-500 mt-0.5" />
                          <div>
                            <span className="text-sm text-blue-700">Attachment:</span>
                            <a
                              href={approval.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700 mt-1 inline-block"
                            >
                              View Document
                            </a>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleReject(approval.id)}
                        disabled={processingId === approval.id}
                        className="flex items-center gap-2 px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <XCircle className="h-4 w-4" />
                        {processingId === approval.id ? 'Processing...' : 'Reject'}
                      </button>
                      
                      <button
                        onClick={() => handleApprove(approval.id)}
                        disabled={processingId === approval.id}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <CheckCircle className="h-4 w-4" />
                        {processingId === approval.id ? 'Processing...' : 'Approve'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default LeaveApprovals;