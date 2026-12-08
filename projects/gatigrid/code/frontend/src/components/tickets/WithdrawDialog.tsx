import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Ticket } from '@/types/hrms';

interface WithdrawDialogProps {
  open: boolean;
  ticket: Ticket;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function WithdrawDialog({
  open,
  ticket,
  onClose,
  onConfirm,
}: WithdrawDialogProps) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    try {
      setLoading(true);
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Failed to withdraw ticket:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Withdraw Ticket</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-warning/10 border border-warning/20">
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-sm text-foreground mb-2">
                Are you sure you want to withdraw this ticket?
              </p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• This action cannot be undone</li>
                <li>• The ticket will be hidden from HR and Admin</li>
                <li>• You will still be able to view it</li>
                <li>• No further actions can be taken on this ticket</li>
              </ul>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-muted/50">
            <p className="font-medium text-sm text-foreground">{ticket.title}</p>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {ticket.description}
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? 'Withdrawing...' : 'Withdraw Ticket'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
