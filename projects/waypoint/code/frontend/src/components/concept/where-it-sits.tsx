'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { Concept, ConceptDetail } from '@/types/api';
import { Skeleton } from '@/components/ui/skeleton';
import { ConceptWeb } from './concept-web';

// The picture is only fetched when it is on the page, and it is a small SVG drawn from data already loaded.
const ConceptMapTab = dynamic(() => import('./concept-map-tab').then((m) => m.ConceptMapTab), { loading: () => <Skeleton className="h-40 w-full" /> });

/** This topic among its neighbours, drawn one of two ways: Web (moving, like a note graph) or Path (left to right, in learning order). */
export function WhereItSits({ concept, spaceConcepts, onChanged }: { concept: ConceptDetail; spaceConcepts: Concept[]; onChanged: () => void }) {
  const [mode, setMode] = useState<'web' | 'path'>('path');
  return (
    <div className="space-y-3">
      <div className="flex w-fit gap-0.5 rounded-md border border-border p-0.5" role="group" aria-label="How to draw it">
        {(['path', 'web'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`min-h-[36px] rounded-sm px-3.5 py-1 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${mode === m ? 'bg-accent font-medium text-accent-fg' : 'text-muted-fg hover:text-fg'}`}
          >
            {m === 'web' ? 'Web' : 'Path'}
          </button>
        ))}
      </div>
      {mode === 'web' ? <ConceptWeb concept={concept} spaceConcepts={spaceConcepts} /> : <ConceptMapTab concept={concept} spaceConcepts={spaceConcepts} onChanged={onChanged} compact />}
    </div>
  );
}
