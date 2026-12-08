import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, MessageSquare, AlertTriangle, AlertCircle, Info, MoreVertical, Edit2, XCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ticketApi } from '@/lib/api';
import type { Ticket, TicketStatus, TicketCategory, TicketPriority, TicketListResponse } from '@/types/hrms';
import { EditTicketDialog } from '@/components/tickets/EditTicketDialog';
import { WithdrawDialog } from '@/components/tickets/WithdrawDialog';
import { WithdrawnBadge } from '@/components/tickets/WithdrawnBadge';

const statusStyles: Record<TicketStatus, string> = {
  OPEN: 'bg-warning/15 text-warning border-warning/20',
  IN_PROGRESS: 'bg-info/15 text-info border-info/20',
  WAITING_FOR_RESPONSE: 'bg-purple-500/15 text-purple-500 border-purple-500/20',
  RESOLVED: 'bg-success/15 text-success border-success/20',
  CLOSED: 'bg-muted text-muted-foreground border-border',
  CANCELLED: 'bg-destructive/15 text-destructive border-destructive/20',
};

const priorityConfig = {
  LOW: { color: 'text-muted-foreground', icon: Info, label: 'Low' },
  MEDIUM: { color: 'text-info', icon: AlertCircle, label: 'Medium' },
  HIGH: { color: 'text-warning', icon: AlertTriangle, label: 'High' },
  URGENT: { color: 'text-destructive', icon: AlertTriangle, label: 'Urgent' },
};

const categoryLabels: Record<TicketCategory, string> = {
  IT_SUPPORT: 'IT Support',
  HR_QUERY: 'HR Query',
  FACILITIES: 'Facilities',
  PAYROLL: 'Payroll',
  BENEFITS: 'Benefits',
  EQUIPMENT: 'Equipment',
  ACCESS_REQUEST: 'Access Request',
  OTHER: 'Other',
};

export default function Tickets() {
  const { hasRole } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isResponseOpen, setIsResponseOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  // Edit and Withdraw states
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [withdrawingTicket, setWithdrawingTicket] = useState<Ticket | null>(null);
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    category: '' as TicketCategory,
    priority: '' as TicketPriority,
  });
  const [responseForm, setResponseForm] = useState({
    content: '',
    status: '',
  });

  const isHRorAdmin = hasRole('SUPER_ADMIN', 'ADMIN', 'HR');

  // Load tickets
  const loadTickets = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterPriority !== 'all') params.priority = filterPriority;
      if (searchQuery) params.search = searchQuery;

      const response = await ticketApi.getAll(params);
      const data: TicketListResponse = response.data;
      
      setTickets(data.tickets);
      setPagination({
        page: data.page,
        limit: data.limit,
        total: data.total,
        totalPages: data.totalPages,
      });
    } catch (error) {
      console.error('Failed to load tickets:', error);
      toast({
        title: 'Error',
        description: 'Failed to load tickets. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [pagination.page, filterStatus, filterPriority, searchQuery]);

  const handleCreateTicket = async () => {
    try {
      if (!createForm.title || !createForm.description || !createForm.category || !createForm.priority) {
        toast({
          title: 'Validation Error',
          description: 'Please fill in all required fields.',
          variant: 'destructive',
        });
        return;
      }

      await ticketApi.create(createForm);
      
      toast({
        title: 'Ticket Created',
        description: 'Your ticket has been submitted successfully.',
      });
      
      setIsCreateOpen(false);
      setCreateForm({
        title: '',
        description: '',
        category: '' as TicketCategory,
        priority: '' as TicketPriority,
      });
      
      loadTickets();
    } catch (error) {
      console.error('Failed to create ticket:', error);
      toast({
        title: 'Error',
        description: 'Failed to create ticket. Please try again.',
        variant: 'destructive',
      });
    }
  };

 const handleRespond = async () => {
  try {
    if (!selectedTicket || !responseForm.content.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please provide a response.',
        variant: 'destructive',
      });
      return;
    }

    await ticketApi.respond(
      selectedTicket.id,
      responseForm.content,
      responseForm.status || undefined
    );

    toast({
      title: 'Response Added',
      description: 'Your response has been added successfully.',
    });

    setIsResponseOpen(false);
    setSelectedTicket(null);
    setResponseForm({
      content: '',
      status: '',
    });

    await loadTickets();
  } catch (error: any) {
    console.error('Failed to respond to ticket:', error);

    toast({
      title: 'Error',
      description:
        error?.response?.data?.message ||
        'Failed to add response. Please try again.',
      variant: 'destructive',
    });
  }
};


  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleEditTicket = async (updates: Partial<Ticket>) => {
    if (!editingTicket) return;
    
    try {
      await ticketApi.update(editingTicket.id, updates);
      
      toast({
        title: 'Ticket Updated',
        description: 'The ticket has been updated successfully.',
      });
      
      setIsEditDialogOpen(false);
      setEditingTicket(null);
      loadTickets();
    } catch (error: any) {
      console.error('Failed to update ticket:', error);
      const errorMessage = error?.response?.data?.message || 'Failed to update ticket. Please try again.';
      
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleWithdrawTicket = async () => {
    if (!withdrawingTicket) return;
    
    try {
      await ticketApi.withdraw(withdrawingTicket.id);
      
      toast({
        title: 'Ticket Withdrawn',
        description: 'Your ticket has been withdrawn successfully. It is now hidden from HR and Admin.',
      });
      
      setIsWithdrawDialogOpen(false);
      setWithdrawingTicket(null);
      loadTickets();
    } catch (error: any) {
      console.error('Failed to withdraw ticket:', error);
      const errorMessage = error?.response?.data?.message || 'Failed to withdraw ticket. Please try again.';
      
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Support Tickets</h1>
          <p className="text-muted-foreground">Submit and track support requests</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-primary/90 shadow-glow-teal">
              <Plus className="w-4 h-4 mr-2" />
              New Ticket
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading">Create Support Ticket</DialogTitle>
            </DialogHeader>
            <form className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input 
                  placeholder="Brief description of your issue" 
                  value={createForm.title}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select 
                    value={createForm.category} 
                    onValueChange={(value) => setCreateForm(prev => ({ ...prev, category: value as TicketCategory }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IT_SUPPORT">IT Support</SelectItem>
                      <SelectItem value="HR_QUERY">HR Query</SelectItem>
                      <SelectItem value="FACILITIES">Facilities</SelectItem>
                      <SelectItem value="PAYROLL">Payroll</SelectItem>
                      <SelectItem value="BENEFITS">Benefits</SelectItem>
                      <SelectItem value="EQUIPMENT">Equipment</SelectItem>
                      <SelectItem value="ACCESS_REQUEST">Access Request</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select 
                    value={createForm.priority} 
                    onValueChange={(value) => setCreateForm(prev => ({ ...prev, priority: value as TicketPriority }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  placeholder="Provide detailed information about your issue..." 
                  rows={4} 
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleCreateTicket}>
                  Submit Ticket
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="border border-border/50 shadow-card">
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search tickets..." 
                className="pl-9" 
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="WAITING_FOR_RESPONSE">Waiting</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading tickets...</div>
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((ticket, index) => {
            const PriorityIcon = priorityConfig[ticket.priority].icon;
            const isWithdrawn = !!ticket.withdrawnAt;
            const hasResponses = ticket.responses && ticket.responses.length > 0;
            const canEdit = isHRorAdmin || (!hasResponses && !['CLOSED', 'CANCELLED','RESOLVED'].includes(ticket.status) && !isWithdrawn);
            const canWithdraw = !isHRorAdmin && !isWithdrawn && !['CLOSED', 'CANCELLED','RESOLVED'].includes(ticket.status);
            
            return (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className={cn(
                  "border border-border/50 shadow-card hover:shadow-elevated transition-shadow",
                  isWithdrawn && "opacity-60 bg-muted/20"
                )}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className={cn('border', statusStyles[ticket.status])}>
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          <Badge variant="outline" className="gap-1.5">
                            <PriorityIcon className={cn('w-3 h-3', priorityConfig[ticket.priority].color)} />
                            {priorityConfig[ticket.priority].label}
                          </Badge>
                          <Badge variant="secondary">
                            {categoryLabels[ticket.category]}
                          </Badge>
                        </div>
                        
                        <h3 className="text-lg font-semibold text-foreground mb-1">
                          {ticket.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {ticket.description}
                        </p>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-[10px] text-primary-foreground font-semibold">
                              {ticket.creator.firstName?.[0] || 'U'}
                              {ticket.creator.lastName?.[0] || 'U'}
                            </div>
                            <span>{ticket.creator.firstName} {ticket.creator.lastName}</span>
                          </div>
                          <span>•</span>
                          <span>{format(parseISO(ticket.createdAt), 'MMM d, yyyy h:mm a')}</span>
                          {ticket.assignedTo && (
                            <>
                              <span>•</span>
                              <span>Assigned to: {ticket.assignedTo.firstName} {ticket.assignedTo.lastName}</span>
                            </>
                          )}
                        </div>

                        {isWithdrawn && ticket.withdrawnAt && (
                          <div className="mt-4">
                            <WithdrawnBadge withdrawnAt={ticket.withdrawnAt} />
                          </div>
                        )}

                        {ticket.responses && ticket.responses.length > 0 && (
                          <div className="mt-4 p-3 rounded-lg bg-success/5 border border-success/20">
                            <div className="flex items-center gap-2 text-sm text-success font-medium mb-1">
                              <MessageSquare className="w-4 h-4" />
                              Latest Response
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {ticket.responses[ticket.responses.length - 1].content}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        {isHRorAdmin && (ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS') && !isWithdrawn && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              setResponseForm({ content: '', status: ticket.status });
                              setIsResponseOpen(true);
                            }}
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Respond
                          </Button>
                        )}
                        
                        {canEdit && !isWithdrawn && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTicket(ticket);
                              setIsEditDialogOpen(true);
                            }}
                          >
                            <Edit2 className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        )}
                        
                        {canWithdraw && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setWithdrawingTicket(ticket);
                              setIsWithdrawDialogOpen(true);
                            }}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}

          {tickets.length === 0 && (
            <div className="text-center py-12">
              <div className="text-muted-foreground">No tickets found</div>
            </div>
          )}
        </div>
      )}

      {/* Response Dialog */}
      <Dialog open={isResponseOpen} onOpenChange={setIsResponseOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Respond to Ticket</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="font-medium text-sm">{selectedTicket?.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{selectedTicket?.description}</p>
            </div>
            <div className="space-y-2">
              <Label>Update Status</Label>
              <Select 
                value={responseForm.status || selectedTicket?.status} 
                onValueChange={(value) => setResponseForm(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="WAITING_FOR_RESPONSE">Waiting for Response</SelectItem>
                  <SelectItem value="RESOLVED">Resolved</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Response</Label>
              <Textarea 
                placeholder="Provide your response..." 
                rows={4} 
                value={responseForm.content}
                onChange={(e) => setResponseForm(prev => ({ ...prev, content: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setIsResponseOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleRespond}>
                Submit Response
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Ticket Dialog */}
      {editingTicket && (
        <EditTicketDialog
          open={isEditDialogOpen}
          ticket={editingTicket}
          onClose={() => {
            setIsEditDialogOpen(false);
            setEditingTicket(null);
          }}
          onSave={handleEditTicket}
          isHRorAdmin={isHRorAdmin}
        />
      )}

      {/* Withdraw Ticket Dialog */}
      {withdrawingTicket && (
        <WithdrawDialog
          open={isWithdrawDialogOpen}
          ticket={withdrawingTicket}
          onClose={() => {
            setIsWithdrawDialogOpen(false);
            setWithdrawingTicket(null);
          }}
          onConfirm={handleWithdrawTicket}
        />
      )}
    </motion.div>
  );
}
