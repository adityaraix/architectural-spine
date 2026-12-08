import { format, parseISO } from 'date-fns';
import { XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface WithdrawnBadgeProps {
  withdrawnAt: string;
}

export function WithdrawnBadge({ withdrawnAt }: WithdrawnBadgeProps) {
  return (
    <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
        <XCircle className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="flex-1">
        <Badge variant="secondary" className="mb-1">
          Withdrawn
        </Badge>
        <p className="text-xs text-muted-foreground">
          Withdrawn on {format(parseISO(withdrawnAt), 'MMM d, yyyy h:mm a')}
        </p>
      </div>
    </div>
  );
}
