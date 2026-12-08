import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Clock, User } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { LeaveRequest } from '@/types/hrms';

interface ApprovalQueueProps {
  requests?: LeaveRequest[];
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  className?: string;
}

// Mock data
const mockRequests: Partial<LeaveRequest>[] = [
  {
    id: '1',
    user: { firstName: 'Sarah', lastName: 'Johnson', department: 'Engineering' } as any,
    leaveType: { name: 'Annual Leave' } as any,
    startDate: '2026-01-15',
    endDate: '2026-01-17',
    totalDays: 3,
    status: 'PENDING',
    createdAt: '2026-01-06T10:00:00Z',
  },
  {
    id: '2',
    user: { firstName: 'Mike', lastName: 'Chen', department: 'Design' } as any,
    leaveType: { name: 'Sick Leave' } as any,
    startDate: '2026-01-12',
    endDate: '2026-01-12',
    totalDays: 1,
    status: 'PENDING',
    createdAt: '2026-01-06T09:30:00Z',
  },
  {
    id: '3',
    user: { firstName: 'Emily', lastName: 'Davis', department: 'Marketing' } as any,
    leaveType: { name: 'Personal Leave' } as any,
    startDate: '2026-01-20',
    endDate: '2026-01-22',
    totalDays: 3,
    status: 'PENDING',
    createdAt: '2026-01-05T14:00:00Z',
  },
];

export function ApprovalQueue({
  requests = mockRequests as LeaveRequest[],
  onApprove,
  onReject,
  className,
}: ApprovalQueueProps) {
  if (requests.length === 0) {
    return (
      <Card className={cn('border border-border/50 shadow-card', className)}>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" />
            <CardTitle className="text-base font-heading">Pending Approvals</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="w-12 h-12 text-success/50 mb-2" />
            <p className="text-muted-foreground">All caught up!</p>
            <p className="text-sm text-muted-foreground/70">No pending approvals</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('border border-border/50 shadow-card', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" />
            <CardTitle className="text-base font-heading">Pending Approvals</CardTitle>
          </div>
          <Badge className="badge-pending">{requests.length}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {requests.slice(0, 5).map((request, index) => (
            <motion.div
              key={request.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-3 rounded-lg border border-border/50 bg-card hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground font-semibold text-sm">
                    {request.user?.firstName[0]}
                    {request.user?.lastName[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground">
                      {request.user?.firstName} {request.user?.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {request.leaveType?.name} • {request.totalDays} day{request.totalDays !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(parseISO(request.startDate), 'MMM d')} - {format(parseISO(request.endDate), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-success hover:bg-success/10 hover:text-success"
                    onClick={() => onApprove?.(request.id)}
                  >
                    <CheckCircle className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onReject?.(request.id)}
                  >
                    <XCircle className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
