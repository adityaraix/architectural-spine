'use client';

import { useEffect, useState } from 'react';

/** After a few seconds of waiting on an AI call, says it is still going (free models can take a minute) so it never looks stuck. */
export function SlowHint({ active, after = 8000 }: { active: boolean; after?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!active) return;
    const timer = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(timer);
  }, [active, after]);
  if (!active || !slow) return null;
  return (
    <p role="status" className="animate-fade-in text-xs text-muted-fg">
      Still working. Free AI models can take up to a minute.
    </p>
  );
}
