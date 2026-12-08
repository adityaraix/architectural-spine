import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Inbox,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { format, differenceInHours } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { dashboardApi, leaveApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface QueueItem {
  id: string;
  type: 'leave';
  priority: 'high' | 'medium' | 'low';
  employee: {
    name: string;
    department: string;
    email: string;
  };
  details: string;
  submittedAt: string;
  slaDeadline: string;
  selected?: boolean;
}

const priorityConfig = {
  high: { color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20' },
  medium: { color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/20' },
  low: { color: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
};

const typeIcons = {
  leave: Calendar,
};

export function HROperationsHub() {
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    pendingQueue: 0,
    approvedToday: 0,
    slaBreached: 0,
    avgProcessingTime: '0h',
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadHRDashboardData();
  }, []);

  const loadHRDashboardData = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.getHRDashboard();
      const data = response.data;
      
      setQueueItems(data.queueItems || []);
      setStats(data.stats || {
        pendingQueue: 0,
        approvedToday: 0,
        slaBreached: 0,
        avgProcessingTime: '0h',
      });
    } catch (error) {
      console.error('Failed to load HR dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveItem = async (itemId: string) => {
    try {
      await leaveApi.approveLeave(itemId, 'Approved from HR dashboard');
      toast({
        title: 'Success',
        description: 'Request approved successfully.',
        variant: 'default',
      });
      await loadHRDashboardData();
    } catch (error) {
      console.error('Failed to approve request:', error);
      toast({
        title: 'Error',
        description: 'Failed to approve request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleRejectItem = async (itemId: string) => {
    try {
      await leaveApi.rejectLeave(itemId, 'Rejected from HR dashboard');
      toast({
        title: 'Success',
        description: 'Request rejected successfully.',
        variant: 'default',
      });
      await loadHRDashboardData();
    } catch (error) {
      console.error('Failed to reject request:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const filteredItems = queueItems.filter((item) => {
    const matchesType = filterType === 'all' || item.type === filterType;
    const matchesSearch = searchQuery === '' || 
      item.employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.employee.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const toggleSelectAll = () => {
    if (selectedItems.length === filteredItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredItems.map(i => i.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = async () => {
    try {
      await Promise.all(selectedItems.map(id => leaveApi.approveLeave(id, 'Bulk approved from HR dashboard')));
      toast({
        title: 'Success',
        description: `${selectedItems.length} requests approved successfully.`,
        variant: 'default',
      });
      setSelectedItems([]);
      await loadHRDashboardData();
    } catch (error) {
      console.error('Failed to bulk approve:', error);
      toast({
        title: 'Error',
        description: 'Failed to approve some requests. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleBulkReject = async () => {
    try {
      await Promise.all(selectedItems.map(id => leaveApi.rejectLeave(id, 'Bulk rejected from HR dashboard')));
      toast({
        title: 'Success',
        description: `${selectedItems.length} requests rejected successfully.`,
        variant: 'default',
      });
      setSelectedItems([]);
      await loadHRDashboardData();
    } catch (error) {
      console.error('Failed to bulk reject:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject some requests. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const getAgingStatus = (submittedAt: string, slaDeadline: string) => {
    const now = new Date();
    const deadline = new Date(slaDeadline);
    const hoursRemaining = differenceInHours(deadline, now);
    
    if (hoursRemaining < 0) return { label: 'Overdue', color: 'text-destructive', urgent: true };
    if (hoursRemaining < 4) return { label: `${hoursRemaining}h left`, color: 'text-destructive', urgent: true };
    if (hoursRemaining < 24) return { label: `${hoursRemaining}h left`, color: 'text-warning', urgent: false };
    return { label: `${Math.floor(hoursRemaining / 24)}d left`, color: 'text-muted-foreground', urgent: false };
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg"></div>
            ))}
          </div>
          <div className="h-96 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Pending Queue</p>
                <p className="text-2xl font-bold font-heading">{stats.pendingQueue}</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10">
                <Inbox className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Approved Today</p>
                <p className="text-2xl font-bold font-heading text-success">{stats.approvedToday}</p>
              </div>
              <div className="p-3 rounded-xl bg-success/10">
                <CheckCircle className="w-5 h-5 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">SLA Breached</p>
                <p className="text-2xl font-bold font-heading text-destructive">{stats.slaBreached}</p>
              </div>
              <div className="p-3 rounded-xl bg-destructive/10">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/50 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Avg. Processing</p>
                <p className="text-2xl font-bold font-heading">{stats.avgProcessingTime}</p>
              </div>
              <div className="p-3 rounded-xl bg-secondary/10">
                <Clock className="w-5 h-5 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-border/50 shadow-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-heading">Leave Approval Queue</CardTitle>
              <CardDescription>Pending leave requests requiring HR approval</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {selectedItems.length > 0 && (
                <>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="text-success border-success/30 hover:bg-success/10"
                    onClick={handleBulkApprove}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Approve ({selectedItems.length})
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={handleBulkReject}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or department..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Select All Header */}
          <div className="flex items-center gap-3 px-4 py-2 bg-muted/50 border-y border-border">
            <Checkbox
              checked={selectedItems.length === filteredItems.length && filteredItems.length > 0}
              onCheckedChange={toggleSelectAll}
            />
            <span className="text-xs text-muted-foreground">
              {selectedItems.length > 0 
                ? `${selectedItems.length} selected` 
                : 'Select all'}
            </span>
          </div>

          <div className="divide-y divide-border/50">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No pending requests</h3>
                <p className="text-muted-foreground">
                  All leave requests have been processed
                </p>
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const TypeIcon = typeIcons[item.type];
                const config = priorityConfig[item.priority];
                const aging = getAgingStatus(item.submittedAt, item.slaDeadline);
                
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={cn(
                      "flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors",
                      selectedItems.includes(item.id) && "bg-primary/5"
                    )}
                  >
                    <Checkbox
                      checked={selectedItems.includes(item.id)}
                      onCheckedChange={() => toggleSelect(item.id)}
                    />

                    <div className={cn("p-2 rounded-lg", config.bg)}>
                      <TypeIcon className={cn("w-4 h-4", config.color)} />
                    </div>

                    <Avatar className="h-9 w-9 border border-border">
                      <AvatarFallback className="text-xs bg-gradient-to-br from-primary to-secondary text-primary-foreground">
                        {item.employee.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{item.employee.name}</p>
                        <Badge variant="outline" className="text-[10px]">{item.type}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{item.details}</p>
                      <p className="text-[10px] text-muted-foreground">{item.employee.department}</p>
                    </div>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className={cn(
                          "flex items-center gap-1 text-xs px-2 py-1 rounded-full",
                          aging.urgent ? "bg-destructive/10" : "bg-muted"
                        )}>
                          <Clock className={cn("w-3 h-3", aging.color)} />
                          <span className={aging.color}>{aging.label}</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">
                          SLA Deadline: {format(new Date(item.slaDeadline), 'MMM d, HH:mm')}
                        </p>
                      </TooltipContent>
                    </Tooltip>

                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-success hover:text-success hover:bg-success/10"
                        onClick={() => handleApproveItem(item.id)}
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRejectItem(item.id)}
                      >
                        <XCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
