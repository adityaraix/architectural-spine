'use client';

import { useDefaultSpace } from '@/lib/use-default-space';
import { useAiStatus, useCompanion } from '@/lib/use-companion';
import { PageSkeleton } from '@/components/ui/skeleton';
import { Conversation } from '@/components/ask/conversation';

const STARTERS = ['What should I learn today?', 'I only have 15 minutes. What should I do?', 'How was my week?', 'What have I been avoiding?'];

/**
 * Ask the companion what to do next, at length. It answers from your own map, goals, what matters right now and recent
 * work, and the same suggestions Today shows. Nothing you say here is stored on the server. (The same companion is
 * available beside any page from the Ask panel.)
 */
export default function AskPage() {
  const { space, loading } = useDefaultSpace();
  const ai = useAiStatus();
  const companion = useCompanion(space?.id);

  if (loading || !space) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title leading-none text-fg">Ask</h1>
        <p className="mt-1 text-sm text-muted-fg">A companion that knows your map, goals and recent work, and answers only from those. It can be wrong, so treat it as a suggestion. What you type here is not saved.</p>
      </div>
      <Conversation companion={companion} connected={ai.connected} loadingStatus={ai.loading} starters={STARTERS} stickyForm />
    </div>
  );
}
