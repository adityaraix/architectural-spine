'use client';

import Link from 'next/link';
import { useDefaultSpace } from '@/lib/use-default-space';
import { ContextEditor } from '@/components/context/context-editor';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function ContextPage() {
  const { space, loading } = useDefaultSpace();
  if (loading || !space) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <Link href="/today" className="inline-flex min-h-10 items-center text-sm text-muted-fg hover:text-fg">
        ← Back to Today
      </Link>
      <h1 className="text-title leading-none text-fg">What matters right now</h1>
      <p className="text-sm text-muted-fg">
        Tell Today what you are focusing on, avoiding or curious about. These expire on their own and never change
        your map unless you choose to keep one.
      </p>
      <ContextEditor spaceId={space.id} showHistory />
    </div>
  );
}
