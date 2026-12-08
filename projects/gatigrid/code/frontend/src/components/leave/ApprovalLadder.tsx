import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  User,
  ArrowRight,
  Eye,
  Timer,
  Bell,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { format, formatDistanceToNow, differenceInHours } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface ApprovalStep {
  id: string;
  level: number;
  approver: {
    name: string;
    role: string;
    avatar?: string;
  };
  status: 'completed' | 'active' | 'pending' | 'skipped';
  timestamp?: string;
  comment?: string;
  slaHours: number;
  escalateTo?: {
    name: string;
    role: string;
  };
}

interface ApprovalRequest {
  id: string;
  type: string;
  employee: {
    name: string;
    department: string;
    avatar?: string;
  };
  details: string;
  requestedAt: string;
  steps: ApprovalStep[];
  currentLevel: number;
  totalLevels: number;
}

const mockApprovalRequests: ApprovalRequest[] = [
  {
    id: '1',
    type: 'Annual Leave',
    employee: { name: 'John Doe', department: 'Engineering' },
    details: 'Jan 15 - Jan 17, 2026 (3 days)',
    requestedAt: '2026-01-06T10:30:00Z',
    currentLevel: 2,
    totalLevels: 3,
    steps: [
      {
        id: 's1',
        level: 1,
        approver: { name: 'Sarah Manager', role: 'Team Lead' },
        status: 'completed',
        timestamp: '2026-01-06T14:00:00Z',
        comment: 'Approved. Workload is manageable.',
        slaHours: 24,
      },
      {
        id: 's2',
        level: 2,
        approver: { name: 'Mike Director', role: 'Engineering Director' },
        status: 'active',
        slaHours: 48,
        escalateTo: { name: 'VP Engineering', role: 'Vice President' },
      },
      {
        id: 's3',
        level: 3,
        approver: { name: 'HR Team', role: 'HR Department' },
        status: 'pending',
        slaHours: 24,
      },
    ],
  },
  {
    id: '2',
    type: 'Sick Leave',
    employee: { name: 'Jane Smith', department: 'Design' },
    details: 'Jan 10, 2026 (1 day)',
    requestedAt: '2026-01-06T08:00:00Z',
    currentLevel: 1,
    totalLevels: 2,
    steps: [
      {
        id: 's1',
        level: 1,
        approver: { name: 'Alex Lead', role: 'Design Lead' },
        status: 'active',
        slaHours: 24,
        escalateTo: { name: 'Creative Director', role: 'Director' },
      },
      {
        id: 's2',
        level: 2,
        approver: { name: 'HR Team', role: 'HR Department' },
        status: 'pending',
        slaHours: 24,
      },
    ],
  },
];

function SLATimer({ requestedAt, slaHours, currentStepTimestamp }: { 
  requestedAt: string; 
  slaHours: number; 
  currentStepTimestamp?: string;
}) {
  const startTime = currentStepTimestamp ? new Date(currentStepTimestamp) : new Date(requestedAt);
  const now = new Date();
  const hoursElapsed = differenceInHours(now, startTime);
  const hoursRemaining = Math.max(0, slaHours - hoursElapsed);
  const percentageUsed = Math.min(100, (hoursElapsed / slaHours) * 100);
  const isOverdue = hoursRemaining === 0;
  const isWarning = hoursRemaining <= slaHours * 0.25 && !isOverdue;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">SLA Progress</span>
        <span className={cn(
          "font-medium",
          isOverdue && "text-destructive",
          isWarning && "text-warning",
          !isOverdue && !isWarning && "text-muted-foreground"
        )}>
          {isOverdue ? 'Overdue' : `${hoursRemaining}h remaining`}
        </span>
      </div>
      <Progress 
        value={percentageUsed} 
        className={cn(
          "h-1.5",
          isOverdue && "[&>div]:bg-destructive",
          isWarning && "[&>div]:bg-warning"
        )}
      />
      {isWarning && !isOverdue && (
        <div className="flex items-center gap-1 text-xs text-warning">
          <AlertTriangle className="w-3 h-3" />
          Escalating soon
        </div>
      )}
    </div>
  );
}

interface ApprovalLadderProps {
  showAll?: boolean;
  maxItems?: number;
}

export function ApprovalLadder({ showAll = false, maxItems = 3 }: ApprovalLadderProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewPathRequest, setViewPathRequest] = useState<ApprovalRequest | null>(null);

  const displayRequests = showAll ? mockApprovalRequests : mockApprovalRequests.slice(0, maxItems);

  return (
    <Card className="border border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-warning/10">
              <Clock className="w-4 h-4 text-warning" />
            </div>
            <div>
              <CardTitle className="text-base font-heading">Approval Queue</CardTitle>
              <p className="text-xs text-muted-foreground">
                {mockApprovalRequests.length} pending • Track approval status
              </p>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Bell className="w-3 h-3" />
            {mockApprovalRequests.filter(r => 
              r.steps.find(s => s.status === 'active')
            ).length} Action Required
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {displayRequests.map((request) => {
          const isExpanded = expandedId === request.id;
          const activeStep = request.steps.find(s => s.status === 'active');
          
          return (
            <motion.div
              key={request.id}
              layout
              className="p-4 rounded-xl border border-border/50 bg-gradient-to-r from-card to-muted/10"
            >
              {/* Request Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border-2 border-primary/20">
                    <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-sm">
                      {request.employee.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{request.employee.name}</p>
                    <p className="text-xs text-muted-foreground">{request.employee.department}</p>
                  </div>
                </div>
                <Badge className="badge-pending">
                  {request.type}
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground mb-3">{request.details}</p>

              {/* Progress Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Approval Progress</span>
                  <span className="font-medium">
                    Level {request.currentLevel} of {request.totalLevels}
                  </span>
                </div>
                <div className="flex gap-1">
                  {request.steps.map((step, index) => (
                    <div
                      key={step.id}
                      className={cn(
                        "h-2 flex-1 rounded-full transition-colors",
                        step.status === 'completed' && "bg-success",
                        step.status === 'active' && "bg-warning animate-pulse",
                        step.status === 'pending' && "bg-muted",
                        step.status === 'skipped' && "bg-muted/50"
                      )}
                    />
                  ))}
                </div>
              </div>

              {/* SLA Timer for Active Step */}
              {activeStep && (
                <div className="mb-3">
                  <SLATimer 
                    requestedAt={request.requestedAt}
                    slaHours={activeStep.slaHours}
                    currentStepTimestamp={request.steps.find(s => s.status === 'completed')?.timestamp}
                  />
                </div>
              )}

              {/* Expandable Steps */}
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-between text-xs h-8"
                onClick={() => setExpandedId(isExpanded ? null : request.id)}
              >
                <span>View Approval Ladder</span>
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>

              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 space-y-3"
                >
                  {request.steps.map((step, index) => (
                    <div key={step.id} className="flex items-start gap-3">
                      {/* Step Connector */}
                      <div className="flex flex-col items-center">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center border-2",
                          step.status === 'completed' && "bg-success border-success text-success-foreground",
                          step.status === 'active' && "bg-warning/20 border-warning text-warning animate-pulse-glow",
                          step.status === 'pending' && "bg-muted border-border text-muted-foreground",
                          step.status === 'skipped' && "bg-muted/50 border-border/50 text-muted-foreground/50"
                        )}>
                          {step.status === 'completed' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : step.status === 'active' ? (
                            <Clock className="w-4 h-4" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </div>
                        {index < request.steps.length - 1 && (
                          <div className={cn(
                            "w-0.5 h-8 mt-1",
                            step.status === 'completed' ? "bg-success" : "bg-border"
                          )} />
                        )}
                      </div>

                      {/* Step Content */}
                      <div className="flex-1 pb-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">L{step.level}: {step.approver.name}</p>
                            <p className="text-xs text-muted-foreground">{step.approver.role}</p>
                          </div>
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "text-[10px]",
                              step.status === 'completed' && "badge-approved",
                              step.status === 'active' && "badge-pending",
                              step.status === 'pending' && "text-muted-foreground"
                            )}
                          >
                            {step.status}
                          </Badge>
                        </div>
                        
                        {step.timestamp && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(step.timestamp), 'MMM d, h:mm a')}
                          </p>
                        )}
                        
                        {step.comment && (
                          <p className="text-xs text-foreground/80 mt-1 italic">
                            "{step.comment}"
                          </p>
                        )}

                        {step.status === 'active' && step.escalateTo && (
                          <div className="mt-2 p-2 rounded-lg bg-warning/10 border border-warning/20">
                            <div className="flex items-center gap-2 text-xs">
                              <AlertTriangle className="w-3 h-3 text-warning" />
                              <span className="text-warning font-medium">Escalation Path:</span>
                              <span>{step.escalateTo.name} ({step.escalateTo.role})</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-border/50">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
                      <Eye className="w-3 h-3" />
                      View Path
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Escalation Path</DialogTitle>
                      <DialogDescription>
                        View the escalation path for this leave request if it's not approved within the SLA timeframe.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <p className="text-sm text-muted-foreground mb-4">
                        If not approved within SLA, this request will escalate through:
                      </p>
                      <div className="space-y-3">
                        {request.steps.filter(s => s.escalateTo).map((step) => (
                          <div key={step.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                            <div className="p-2 rounded-full bg-warning/10">
                              <Timer className="w-4 h-4 text-warning" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-medium">After {step.slaHours}h at L{step.level}</p>
                              <p className="text-xs text-muted-foreground">
                                Escalates from {step.approver.name} → {step.escalateTo?.name}
                              </p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}
