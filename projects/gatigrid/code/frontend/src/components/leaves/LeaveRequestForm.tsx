import { useState, useEffect } from 'react';
import { Calendar, Calculator, AlertCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { leaveApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  paid: boolean;
}

interface LeaveBalance {
  id: string;
  balance: number;
  leaveType: LeaveType;
}

interface LeaveDaysCalculation {
  fromDate: Date;
  toDate: Date;
  totalDays: number;
  businessDays: number;
  businessDaysExcludingHolidays: number;
  weekendDays: number;
  holidayDays: number;
  leaveDeduction: number;
  holidays: Array<{
    name: string;
    date: string;
  }>;
}

interface LeaveRequestFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function LeaveRequestForm({ onSuccess, onCancel }: LeaveRequestFormProps) {
  const { toast } = useToast();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [calculation, setCalculation] = useState<LeaveDaysCalculation | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    leaveTypeId: '',
    fromDate: '',
    toDate: '',
    reason: '',
  });

  // Load leave types and balances
  useEffect(() => {
    loadInitialData();
  }, []);

  // Calculate leave days when dates change
  useEffect(() => {
    if (formData.fromDate && formData.toDate) {
      calculateLeaveDays();
    } else {
      setCalculation(null);
    }
  }, [formData.fromDate, formData.toDate]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [typesResponse, balancesResponse] = await Promise.all([
        leaveApi.getLeaveTypes(),
        leaveApi.getMyBalances(),
      ]);

      setLeaveTypes(typesResponse.data || []);
      setLeaveBalances(balancesResponse.data || []);
    } catch (error) {
      console.error('Failed to load leave data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load leave types and balances.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateLeaveDays = async () => {
    try {
      setCalculating(true);
      const response = await leaveApi.calculateLeaveDays(formData.fromDate, formData.toDate);
      setCalculation(response.data);
    } catch (error) {
      console.error('Failed to calculate leave days:', error);
      setCalculation(null);
    } finally {
      setCalculating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.leaveTypeId || !formData.fromDate || !formData.toDate) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    if (!calculation) {
      toast({
        title: 'Calculation Error',
        description: 'Please wait for leave days calculation to complete.',
        variant: 'destructive',
      });
      return;
    }

    // Check if user has sufficient balance
    const selectedBalance = leaveBalances.find(b => b.leaveType.id === formData.leaveTypeId);
    if (selectedBalance && selectedBalance.balance < calculation.leaveDeduction) {
      toast({
        title: 'Insufficient Balance',
        description: `You need ${calculation.leaveDeduction} days but only have ${selectedBalance.balance} days available.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setSubmitting(true);
      await leaveApi.applyLeave({
        leaveTypeId: formData.leaveTypeId,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        reason: formData.reason,
      });

      toast({
        title: 'Leave Request Submitted',
        description: 'Your leave request has been submitted for approval.',
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Failed to submit leave request:', error);
      toast({
        title: 'Submission Failed',
        description: error.response?.data?.message || 'Failed to submit leave request.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getSelectedBalance = () => {
    return leaveBalances.find(b => b.leaveType.id === formData.leaveTypeId);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          <span className="ml-2">Loading leave data...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          Apply for Leave
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Leave Type Selection */}
          <div className="space-y-2">
            <Label htmlFor="leaveType">Leave Type *</Label>
            <Select
              value={formData.leaveTypeId}
              onValueChange={(value) => setFormData(prev => ({ ...prev, leaveTypeId: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select leave type" />
              </SelectTrigger>
              <SelectContent>
                {leaveTypes.map((type) => {
                  const balance = leaveBalances.find(b => b.leaveType.id === type.id);
                  return (
                    <SelectItem key={type.id} value={type.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{type.name}</span>
                        {balance && (
                          <Badge variant="outline" className="ml-2">
                            {balance.balance} days
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            
            {/* Show selected balance */}
            {formData.leaveTypeId && (
              <div className="text-sm text-muted-foreground">
                Available balance: <strong>{getSelectedBalance()?.balance || 0} days</strong>
              </div>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fromDate">From Date *</Label>
              <Input
                id="fromDate"
                type="date"
                value={formData.fromDate}
                onChange={(e) => setFormData(prev => ({ ...prev, fromDate: e.target.value }))}
                min={format(new Date(), 'yyyy-MM-dd')}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="toDate">To Date *</Label>
              <Input
                id="toDate"
                type="date"
                value={formData.toDate}
                onChange={(e) => setFormData(prev => ({ ...prev, toDate: e.target.value }))}
                min={formData.fromDate || format(new Date(), 'yyyy-MM-dd')}
              />
            </div>
          </div>

          {/* Leave Days Calculation */}
          {calculating && (
            <Alert>
              <Calculator className="h-4 w-4" />
              <AlertDescription>
                Calculating leave days and checking for holidays...
              </AlertDescription>
            </Alert>
          )}

          {calculation && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  Leave Days Calculation
                </h4>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total Days:</span>
                    <div className="font-medium">{calculation.totalDays}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Business Days:</span>
                    <div className="font-medium">{calculation.businessDays}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Weekends:</span>
                    <div className="font-medium">{calculation.weekendDays}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Holidays:</span>
                    <div className="font-medium">{calculation.holidayDays}</div>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-white rounded-lg border">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Leave Days to be Deducted:</span>
                    <Badge variant="default" className="text-lg px-3 py-1">
                      {calculation.leaveDeduction} days
                    </Badge>
                  </div>
                </div>

                {/* Show holidays in range */}
                {calculation.holidays.length > 0 && (
                  <div className="mt-4">
                    <h5 className="text-sm font-medium mb-2">Holidays in your leave period:</h5>
                    <div className="space-y-1">
                      {calculation.holidays.map((holiday, index) => (
                        <div key={index} className="flex items-center justify-between text-sm bg-green-50 p-2 rounded">
                          <span>{holiday.name}</span>
                          <span className="text-muted-foreground">
                            {format(new Date(holiday.date), 'MMM d, yyyy')}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-green-700">
                      <Info className="w-3 h-3 inline mr-1" />
                      Holidays are excluded from leave deduction
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Balance Warning */}
          {calculation && formData.leaveTypeId && (
            (() => {
              const balance = getSelectedBalance();
              if (balance && balance.balance < calculation.leaveDeduction) {
                return (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Insufficient leave balance. You need {calculation.leaveDeduction} days but only have {balance.balance} days available.
                    </AlertDescription>
                  </Alert>
                );
              }
              return null;
            })()
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason (Optional)</Label>
            <Textarea
              id="reason"
              placeholder="Enter reason for leave..."
              value={formData.reason}
              onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              disabled={
                submitting || 
                calculating || 
                !calculation ||
                (formData.leaveTypeId && getSelectedBalance()?.balance! < calculation.leaveDeduction)
              }
            >
              {submitting ? 'Submitting...' : 'Submit Leave Request'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}