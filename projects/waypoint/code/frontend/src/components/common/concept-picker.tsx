'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { Concept } from '@/types/api';

/**
 * A minimal multi-select over the space's concepts. Fine at the scale a
 * personal knowledge graph reaches (hundreds, not thousands) -- a proper
 * searchable combobox can replace this later without touching callers.
 */
export function ConceptPicker({
  spaceId,
  selected,
  onChange,
}: {
  spaceId: string;
  selected: string[];
  onChange: (conceptIds: string[]) => void;
}) {
  const [concepts, setConcepts] = useState<Concept[]>([]);

  useEffect(() => {
    api.get<Concept[]>(`/concepts?spaceId=${spaceId}`, { keepMs: 30_000 }).then(setConcepts);
  }, [spaceId]);

  function toggle(conceptId: string) {
    onChange(selected.includes(conceptId) ? selected.filter((id) => id !== conceptId) : [...selected, conceptId]);
  }

  if (concepts.length === 0) {
    return <p className="text-sm text-muted-fg">No concepts yet in this space.</p>;
  }

  return (
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-border p-2">
      {concepts.map((concept) => (
        <label key={concept.id} className="flex items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-muted">
          <input
            type="checkbox"
            checked={selected.includes(concept.id)}
            onChange={() => toggle(concept.id)}
            className="accent-accent"
          />
          <span className="text-fg">{concept.title}</span>
        </label>
      ))}
    </div>
  );
}
