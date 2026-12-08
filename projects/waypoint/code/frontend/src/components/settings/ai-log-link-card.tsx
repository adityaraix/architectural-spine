import Link from 'next/link';

/** A quiet, secondary item: not a card, so it does not compete with connecting an AI. */
export function AiLogLink() {
  return (
    <p className="text-sm text-muted-fg">
      Curious what was sent?{' '}
      <Link href="/settings/ai-log" className="inline-flex min-h-10 items-center font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
        Open the AI log
      </Link>{' '}
      to see the exact prompt and reply of each call.
    </p>
  );
}
