import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/**
 * Design system rule (IMPLEMENTATION_PLAN.md §10.5): errors show the cause
 * in plain words plus Retry -- never a raw stack trace or "something went
 * wrong" with no way forward.
 */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="space-y-3">
      <p className="text-sm text-fg">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </Card>
  );
}
