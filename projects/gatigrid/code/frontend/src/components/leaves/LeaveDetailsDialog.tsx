import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, User, MessageSquare, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { leaveApi } from '@/lib/api';
import { toast } from 'sonner';

interface LeaveRequest {
  id: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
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

interface AuditLog {
  id: string;
  action: string;
  note?: string;
  createdAt: string;
  actor: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

interface LeaveDetailsDialogProps {
  request: LeaveRequest;
  onClose: () => void;
}

export function LeaveDetailsDialog({ request, onClose }: LeaveDetailsDialogProps) {
  const [auditTrail, setAuditTrail] = useState<AuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(true);

  useEffect(() => {
    loadAuditTrail();
  }, [request.id]);

  const loadAuditTrail = async () => {
    try {
      const response = await leaveApi.getAuditTrail(request.id);
      setAuditTrail(response.data);
    } catch (error) {
      console.error('Failed to load audit trail:', error);
      // Don't show error toast for audit trail as it might not be accessible to all users
    } finally {
      setLoadingAudit(false);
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
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getLevelName = (level: number) => {
    switch (level) {
      case 1:
        return 'Manager';
      case 2:
        return 'HR';
      case 3:
        return 'Admin';
      default:
        return `Level ${level}`;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Leave Request Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">{request.leaveType.name}</h3>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(request.status)}`}>
                {request.status}
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <div>
                  <span className="text-gray-500">Duration:</span>
                  <div className="font-medium">
                    {new Date(request.fromDate).toLocaleDateString()} - {new Date(request.toDate).toLocaleDateString()}
                  </div>
                  <div className="text-gray-600">{request.days} business days</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gray-500" />
                <div>
                  <span className="text-gray-500">Applied on:</span>
                  <div className="font-medium">
                    {new Date(request.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>

            {request.reason && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex items-start gap-2">
                  <MessageSquare className="h-4 w-4 text-gray-500 mt-0.5" />
                  <div>
                    <span className="text-gray-500 text-sm">Reason:</span>
                    <p className="text-gray-900 mt-1">{request.reason}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Approval Chain */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Approval Status</h3>
            <div className="space-y-3">
              {request.approvals.map((approval, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(approval.status)}
                    <div>
                      <div className="font-medium text-gray-900">
                        {getLevelName(approval.level)} - {approval.approver.user.firstName} {approval.approver.user.lastName}
                      </div>
                      <div className="text-sm text-gray-500">Level {approval.level}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(approval.status)}`}>
                      {approval.status}
                    </span>
                    {approval.actedAt && (
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(approval.actedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Trail */}
          {auditTrail.length > 0 && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Activity Timeline</h3>
              <div className="space-y-3">
                {auditTrail.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <User className="h-4 w-4 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">
                          {log.actor.user.firstName} {log.actor.user.lastName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {log.action.replace(/_/g, ' ').toLowerCase()}
                      </div>
                      {log.note && (
                        <div className="text-sm text-gray-700 mt-1 italic">
                          "{log.note}"
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingAudit && (
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}