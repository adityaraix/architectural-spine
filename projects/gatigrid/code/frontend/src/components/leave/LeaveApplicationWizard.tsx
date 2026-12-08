import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  ChevronRight,
  ChevronLeft,
  Check,
  AlertCircle,
  Clock,
  Wallet,
  FileText,
  Send,
  Info,
} from 'lucide-react';
import { format, differenceInBusinessDays, addDays, isWeekend, isSameDay } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface LeaveType {
  id: string;
  name: string;
  balance: number;
  maxDays: number;
  pending: number;
  color: string;
}

const leaveTypes: LeaveType[] = [
  { id: '1', name: 'Annual Leave', balance: 13, maxDays: 20, pending: 2, color: 'primary' },
  { id: '2', name: 'Sick Leave', balance: 9, maxDays: 12, pending: 0, color: 'warning' },
  { id: '3', name: 'Personal Leave', balance: 3, maxDays: 5, pending: 1, color: 'secondary' },
  { id: '4', name: 'Comp Off', balance: 3, maxDays: 3, pending: 0, color: 'success' },
];

const holidays = [
  new Date('2026-01-26'), // Republic Day
  new Date('2026-03-17'), // Holi
];

interface LeaveApplicationWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: any) => void;
}

export function LeaveApplicationWizard({ open, onOpenChange, onSubmit }: LeaveApplicationWizardProps) {
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<LeaveType | null>(null);
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalSteps = 4;

  const calculateLeaveDays = useMemo(() => {
    if (!dateRange.from) return 0;
    const endDate = dateRange.to || dateRange.from;
    
    let days = 0;
    let currentDate = dateRange.from;
    
    while (currentDate <= endDate) {
      const isHoliday = holidays.some(h => isSameDay(h, currentDate));
      if (!isWeekend(currentDate) && !isHoliday) {
        days++;
      }
      currentDate = addDays(currentDate, 1);
    }
    
    return days;
  }, [dateRange]);

  const newBalance = useMemo(() => {
    if (!selectedType) return 0;
    return selectedType.balance - calculateLeaveDays - selectedType.pending;
  }, [selectedType, calculateLeaveDays]);

  const isInsufficientBalance = newBalance < 0;

  const handleNext = () => {
    if (step < totalSteps) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    onSubmit?.({
      leaveType: selectedType,
      dateRange,
      days: calculateLeaveDays,
      reason,
    });
    onOpenChange(false);
    // Reset form
    setStep(1);
    setSelectedType(null);
    setDateRange({ from: undefined, to: undefined });
    setReason('');
  };

  const canProceed = () => {
    switch (step) {
      case 1: return selectedType !== null;
      case 2: return dateRange.from !== undefined && !isInsufficientBalance;
      case 3: return reason.length >= 10;
      case 4: return true;
      default: return false;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="font-heading text-lg">Apply for Leave</DialogTitle>
          <DialogDescription>
            Submit a leave request by providing the required details and following the approval process.
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="px-6 pt-4">
          <div className="flex items-center justify-between mb-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 transition-all",
                  step >= s 
                    ? "bg-primary border-primary text-primary-foreground" 
                    : "border-border text-muted-foreground"
                )}>
                  {step > s ? <Check className="w-4 h-4" /> : s}
                </div>
                {s < 4 && (
                  <div className={cn(
                    "w-16 h-0.5 mx-2",
                    step > s ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Leave Type</span>
            <span>Select Dates</span>
            <span>Reason</span>
            <span>Review</span>
          </div>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Leave Type Selection */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <p className="text-sm text-muted-foreground">Select the type of leave you want to apply for:</p>
                <div className="grid grid-cols-2 gap-3">
                  {leaveTypes.map((type) => (
                    <Card
                      key={type.id}
                      className={cn(
                        "cursor-pointer transition-all hover:shadow-md",
                        selectedType?.id === type.id && "ring-2 ring-primary shadow-md"
                      )}
                      onClick={() => setSelectedType(type)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className={cn(
                            "w-3 h-3 rounded-full",
                            type.color === 'primary' && "bg-primary",
                            type.color === 'warning' && "bg-warning",
                            type.color === 'secondary' && "bg-secondary",
                            type.color === 'success' && "bg-success"
                          )} />
                          {selectedType?.id === type.id && (
                            <Check className="w-4 h-4 text-primary" />
                          )}
                        </div>
                        <p className="font-medium text-sm">{type.name}</p>
                        <div className="flex items-center justify-between mt-2 text-xs">
                          <span className="text-muted-foreground">Available:</span>
                          <span className="font-semibold">{type.balance} days</span>
                        </div>
                        {type.pending > 0 && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-warning">
                            <Clock className="w-3 h-3" />
                            {type.pending} locked in pending
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 2: Date Selection */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-sm mb-2 block">Select Date Range</Label>
                    <CalendarComponent
                      mode="range"
                      selected={dateRange}
                      onSelect={(range: any) => setDateRange(range || { from: undefined, to: undefined })}
                      disabled={(date) => date < new Date() || isWeekend(date)}
                      modifiers={{
                        holiday: holidays,
                      }}
                      modifiersStyles={{
                        holiday: { color: 'hsl(var(--destructive))', textDecoration: 'line-through' },
                      }}
                      className="rounded-md border"
                    />
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded bg-muted" />
                        Weekend
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded bg-destructive/20" />
                        Holiday
                      </span>
                    </div>
                  </div>

                  {/* Real-time Impact Sidebar */}
                  <div className="space-y-4">
                    <Card className="border-2 border-dashed border-primary/30 bg-primary/5">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Wallet className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Balance Impact</span>
                        </div>

                        {selectedType && (
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Current Balance</span>
                              <span className="font-semibold">{selectedType.balance} days</span>
                            </div>
                            
                            {selectedType.pending > 0 && (
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Pending Requests</span>
                                <span className="text-warning">-{selectedType.pending} days</span>
                              </div>
                            )}
                            
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">This Request</span>
                              <span className={cn(
                                "font-semibold",
                                calculateLeaveDays > 0 ? "text-destructive" : "text-muted-foreground"
                              )}>
                                {calculateLeaveDays > 0 ? `-${calculateLeaveDays}` : '0'} days
                              </span>
                            </div>
                            
                            <div className="h-px bg-border my-2" />
                            
                            <div className="flex justify-between text-sm">
                              <span className="font-medium">New Balance</span>
                              <span className={cn(
                                "font-bold text-lg",
                                isInsufficientBalance ? "text-destructive" : "text-success"
                              )}>
                                {newBalance} days
                              </span>
                            </div>

                            {isInsufficientBalance && (
                              <div className="p-2 rounded-lg bg-destructive/10 border border-destructive/20">
                                <div className="flex items-center gap-2 text-xs text-destructive">
                                  <AlertCircle className="w-4 h-4" />
                                  <span>Insufficient balance for this request</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {dateRange.from && (
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium text-sm">Selected Period</span>
                          </div>
                          <p className="text-sm">
                            {format(dateRange.from, 'MMM d, yyyy')}
                            {dateRange.to && dateRange.to !== dateRange.from && (
                              <> — {format(dateRange.to, 'MMM d, yyyy')}</>
                            )}
                          </p>
                          <Badge className="mt-2">{calculateLeaveDays} Working Days</Badge>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Reason */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div>
                  <Label className="text-sm mb-2 block">Reason for Leave</Label>
                  <Textarea
                    placeholder="Please provide a brief reason for your leave request (minimum 10 characters)..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <span className={cn(
                      "text-xs",
                      reason.length >= 10 ? "text-success" : "text-muted-foreground"
                    )}>
                      {reason.length}/10 minimum characters
                    </span>
                    {reason.length >= 10 && <Check className="w-4 h-4 text-success" />}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-info/10 border border-info/20">
                  <div className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-info mt-0.5" />
                    <div className="text-xs text-info">
                      <p className="font-medium mb-1">Approval Process</p>
                      <p>Your request will be sent to your direct manager for L1 approval, then to HR for final approval.</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 4: Review */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <Card className="border-2 border-primary/20">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      <span className="font-heading font-semibold">Leave Request Summary</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs">Leave Type</p>
                        <p className="font-medium">{selectedType?.name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Duration</p>
                        <p className="font-medium">{calculateLeaveDays} Working Days</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">From</p>
                        <p className="font-medium">
                          {dateRange.from && format(dateRange.from, 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">To</p>
                        <p className="font-medium">
                          {(dateRange.to || dateRange.from) && format(dateRange.to || dateRange.from!, 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-muted-foreground text-xs mb-1">Reason</p>
                      <p className="text-sm bg-muted/50 p-3 rounded-lg">{reason}</p>
                    </div>

                    <div className="h-px bg-border" />

                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Balance After Approval:</span>
                      <Badge className={cn(
                        "text-base font-bold",
                        isInsufficientBalance ? "bg-destructive" : "badge-approved"
                      )}>
                        {newBalance} days
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between p-6 pt-0 border-t border-border mt-4">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={step === 1}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>

          {step < totalSteps ? (
            <Button
              onClick={handleNext}
              disabled={!canProceed()}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || isInsufficientBalance}
              className="bg-gradient-to-r from-primary to-primary/80 shadow-glow-teal"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Request
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
