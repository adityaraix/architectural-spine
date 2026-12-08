import { useState, useEffect } from 'react';
import { format, startOfWeek, endOfWeek, parseISO, isWithinInterval } from 'date-fns';
import { Calendar, Send, Edit2, Trash2, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { projectManagementApi } from '@/lib/api';

interface DailyUpdate {
  id: string;
  date: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}

interface MyUpdatesTabProps {
  projectId: string;
}

export function MyUpdatesTab({ projectId }: MyUpdatesTabProps) {
  const [updates, setUpdates] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayMessage, setTodayMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState('');
  const { toast } = useToast();

  const today = format(new Date(), 'yyyy-MM-dd');
  const currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const currentWeekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

  const isWeekend = () => {
    const day = new Date().getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  };

  useEffect(() => {
    loadUpdates();
  }, [projectId]);

  const loadUpdates = async () => {
    try {
      setLoading(true);
      const response = await projectManagementApi.getMyDailyUpdates(projectId);
      setUpdates(response.data || []);
      
      // Check if today's update exists
      const todayUpdate = response.data?.find((u: DailyUpdate) => u.date === today);
      if (todayUpdate) {
        setTodayMessage(todayUpdate.message);
      }
    } catch (error: any) {
      console.error('Failed to load updates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load your updates.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToday = async () => {
    if (!todayMessage.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter an update message.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSubmitting(true);
      await projectManagementApi.createDailyUpdate(projectId, {
        date: today,
        message: todayMessage,
      });
      
      toast({
        title: 'Success',
        description: 'Daily update submitted successfully.',
      });
      
      loadUpdates();
    } catch (error: any) {
      console.error('Failed to submit update:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to submit update.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (update: DailyUpdate) => {
    setEditingId(update.id);
    setEditMessage(update.message);
  };

  const handleSaveEdit = async (updateId: string) => {
    if (!editMessage.trim()) {
      toast({
        title: 'Error',
        description: 'Update message cannot be empty.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await projectManagementApi.updateDailyUpdate(projectId, updateId, {
        message: editMessage,
      });
      
      toast({
        title: 'Success',
        description: 'Update edited successfully.',
      });
      
      setEditingId(null);
      loadUpdates();
    } catch (error: any) {
      console.error('Failed to edit update:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to edit update.',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (updateId: string) => {
    if (!confirm('Are you sure you want to delete this update?')) {
      return;
    }

    try {
      await projectManagementApi.deleteDailyUpdate(projectId, updateId);
      
      toast({
        title: 'Success',
        description: 'Update deleted successfully.',
      });
      
      loadUpdates();
    } catch (error: any) {
      console.error('Failed to delete update:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete update.',
        variant: 'destructive',
      });
    }
  };

  const isUpdateEditable = (date: string) => {
    const updateDate = parseISO(date);
    return isWithinInterval(updateDate, { start: currentWeekStart, end: currentWeekEnd });
  };

  const groupUpdatesByWeek = () => {
    const grouped: { [key: string]: DailyUpdate[] } = {};
    
    updates.forEach(update => {
      const updateDate = parseISO(update.date);
      const weekStart = startOfWeek(updateDate, { weekStartsOn: 1 });
      const weekKey = format(weekStart, 'yyyy-MM-dd');
      
      if (!grouped[weekKey]) {
        grouped[weekKey] = [];
      }
      grouped[weekKey].push(update);
    });
    
    return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const weekGroups = groupUpdatesByWeek();

  return (
    <div className="space-y-6">
      {/* Working Day Info Banner */}
      {isWeekend() && (
        <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-1">
                  Weekend - Updates Not Allowed
                </h4>
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Daily updates can only be submitted on working days (Monday-Friday, excluding holidays). 
                  You can submit your update on the next working day.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Today's Update Form */}
      <Card className="border border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Today's Update - {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="What did you work on today? Share your progress, blockers, or achievements..."
            value={todayMessage}
            onChange={(e) => setTodayMessage(e.target.value)}
            rows={4}
            className="resize-none"
            disabled={isWeekend()}
          />
          <Button
            onClick={handleSubmitToday}
            disabled={submitting || !todayMessage.trim() || isWeekend()}
            className="w-full sm:w-auto"
          >
            <Send className="w-4 h-4 mr-2" />
            {submitting ? 'Submitting...' : isWeekend() ? 'Weekend - Updates Disabled' : 'Submit Update'}
          </Button>
        </CardContent>
      </Card>

      {/* Previous Updates */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold">Previous Updates</h3>
        
        {weekGroups.length === 0 ? (
          <Card className="border border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No previous updates yet</p>
            </CardContent>
          </Card>
        ) : (
          weekGroups.map(([weekKey, weekUpdates]) => {
            const weekStart = parseISO(weekKey);
            const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
            const isCurrentWeek = format(weekStart, 'yyyy-MM-dd') === format(currentWeekStart, 'yyyy-MM-dd');
            
            return (
              <Card key={weekKey} className="border border-border/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      Week of {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
                    </CardTitle>
                    {isCurrentWeek ? (
                      <Badge variant="default">Current Week</Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <Lock className="w-3 h-3" />
                        Frozen
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {weekUpdates.sort((a, b) => b.date.localeCompare(a.date)).map(update => {
                    const editable = isUpdateEditable(update.date);
                    const isEditing = editingId === update.id;
                    
                    return (
                      <div
                        key={update.id}
                        className="p-4 rounded-lg border border-border/50 bg-card/50 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {format(parseISO(update.date), 'EEEE, MMM d')}
                          </span>
                          {editable && !isEditing && (
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(update)}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(update.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                          {!editable && (
                            <Lock className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        
                        {isEditing ? (
                          <div className="space-y-2">
                            <Textarea
                              value={editMessage}
                              onChange={(e) => setEditMessage(e.target.value)}
                              rows={3}
                              className="resize-none"
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleSaveEdit(update.id)}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {update.message}
                          </p>
                        )}
                        
                        <div className="text-xs text-muted-foreground">
                          {update.createdAt !== update.updatedAt && 'Edited • '}
                          {format(parseISO(update.updatedAt), 'h:mm a')}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
