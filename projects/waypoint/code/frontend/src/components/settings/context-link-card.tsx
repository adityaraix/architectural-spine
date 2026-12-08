import Link from 'next/link';
import { Card } from '@/components/ui/card';

export function ContextLinkCard() {
  return (
    <Card className="space-y-2">
      <h3 className="eyebrow">What matters right now</h3>
      <p className="text-sm text-muted-fg">Steer Today for a while: focus on something, avoid something, or note what you are curious about.</p>
      <Link href="/settings/context" className="inline-flex min-h-10 items-center text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
        Edit what matters now →
      </Link>
    </Card>
  );
}
