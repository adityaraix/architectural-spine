import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Ticket, TicketStatus, TicketPriority, TicketCategory } from '@/types/hrms';

interface EditTicketDialogProps {
  open: boolean;
  ticket: Ticket;
  onClose: () => void;
  onSave: (updates: Partial<Ticket>) => Promise<void>;
  isHRorAdmin: boolean;
}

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

export function EditTicketDialog({
  open,
  ticket,
  onClose,
  onSave,
  isHRorAdmin,
}: EditTicketDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    category: ticket.category,
    status: ticket.status,
  });

  // Reset form when ticket changes
  useEffect(() => {
    setFormData({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      category: ticket.category,
      status: ticket.status,
    });
  }, [ticket]);

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Build updates object
      const updates: any = {};
      if (formData.title !== ticket.title) updates.title = formData.title;
      if (formData.description !== ticket.description) updates.description = formData.description;
      
      // Only HR/Admin can update these fields
      if (isHRorAdmin) {
        if (formData.priority !== ticket.priority) updates.priority = formData.priority;
        if (formData.category !== ticket.category) updates.category = formData.category;
        if (formData.status !== ticket.status) updates.status = formData.status;
      }
      
      await onSave(updates);
      onClose();
    } catch (error) {
      console.error('Failed to save ticket:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasChanges = () => {
    if (formData.title !== ticket.title) return true;
    if (formData.description !== ticket.description) return true;
    if (isHRorAdmin) {
      if (formData.priority !== ticket.priority) return true;
      if (formData.category !== ticket.category) return true;
      if (formData.status !== ticket.status) return true;
    }
    return false;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Edit Ticket</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Brief description of your issue"
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Provide detailed information..."
              rows={4}
            />
          </div>

          {isHRorAdmin && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as TicketCategory }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as TicketPriority }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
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
                <Label>Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as TicketStatus }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="WAITING_FOR_RESPONSE">Waiting for Response</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={loading || !hasChanges()}>
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
