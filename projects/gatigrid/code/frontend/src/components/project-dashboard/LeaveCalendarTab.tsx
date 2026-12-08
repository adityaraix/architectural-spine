import { useState, useEffect } from 'react';
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { Calendar, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { projectManagementApi } from '@/lib/api';

interface LeaveEntry {
  memberId: string;
  memberName: string;
  memberEmail: string;
  leaveDate: string;
  leaveType: string;
  leaveTypeCode: string;
  leaveTypeColor: string | null;
  status: string;
  halfDayType: string | null;
  leaveRequestId: string;
}

interface LeaveCalendarTabProps {
  projectId: string;
}

export function LeaveCalendarTab({ projectId }: LeaveCalendarTabProps) {
  const [leaves, setLeaves] = useState<LeaveEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadLeaveCalendar();
  }, [projectId]);

  const loadLeaveCalendar = async () => {
    try {
      setLoading(true);
      const now = new Date();
      const startDate = format(startOfMonth(now), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(now), 'yyyy-MM-dd');
      
      const response = await projectManagementApi.getLeaveCalendar(projectId, startDate, endDate);
      
      // Ensure we have an array
      const leaveData = Array.isArray(response.data) ? response.data : [];
      setLeaves(leaveData);
    } catch (error: any) {
      console.error('Failed to load leave calendar:', error);
      setLeaves([]); // Set empty array on error
      toast({
        title: 'Error',
        description: 'Failed to load leave calendar.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const groupLeavesByMember = () => {
    const grouped: { [key: string]: LeaveEntry[] } = {};
    
    leaves.forEach(leave => {
      if (!grouped[leave.memberId]) {
        grouped[leave.memberId] = [];
      }
      grouped[leave.memberId].push(leave);
    });
    
    return grouped;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const groupedLeaves = groupLeavesByMember();
  const memberIds = Object.keys(groupedLeaves);

  return (
    <div className="space-y-6">
      <Card className="border border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Team Leave Calendar - {format(new Date(), 'MMMM yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {leaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No approved leaves this month</p>
            </div>
          ) : (
            <div className="space-y-6">
              {memberIds.map(memberId => {
                const memberLeaves = groupedLeaves[memberId];
                const firstLeave = memberLeaves[0];
                
                return (
                  <div key={memberId} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <h4 className="font-medium">{firstLeave.memberName}</h4>
                      <span className="text-sm text-muted-foreground">
                        ({memberLeaves.length} day{memberLeaves.length !== 1 ? 's' : ''})
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {memberLeaves
                        .sort((a, b) => a.leaveDate.localeCompare(b.leaveDate))
                        .map((leave, index) => (
                          <div
                            key={`${leave.leaveRequestId}-${index}`}
                            className="p-3 rounded-lg border border-border/50 bg-card/50"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium">
                                {format(parseISO(leave.leaveDate), 'MMM d, EEE')}
                              </span>
                              <Badge
                                variant="secondary"
                                style={{
                                  backgroundColor: leave.leaveTypeColor || undefined,
                                  color: leave.leaveTypeColor ? '#fff' : undefined,
                                }}
                              >
                                {leave.leaveTypeCode}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {leave.leaveType}
                              {leave.halfDayType && ` (${leave.halfDayType})`}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
