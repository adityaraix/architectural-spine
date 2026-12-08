'use client';

import { useState } from 'react';
import type { Concept, ConceptDetail } from '@/types/api';
import { ConceptNotesTab } from './concept-notes-tab';
import { ConceptConnections } from './concept-overview';
import { ConnectionAdder } from './concept-map-tab';
import { ConceptExpand } from './concept-expand';
import { RouteRibbon } from './topic-path';
import { WhereItSits } from './where-it-sits';

/**
 * What surrounds the topic: the notes about it, how it connects to other topics (needs first, leads to, belongs to),
 * and where it sits on your map. Connections are edited here; the map picture is optional.
 */
export function TopicKnowledge({ concept, spaceConcepts, onChanged }: { concept: ConceptDetail; spaceConcepts: Concept[]; onChanged: () => void }) {
  const [showMap, setShowMap] = useState(false);
  return (
    <div className="space-y-10">
      <section aria-labelledby="knowledge-notes-heading" className="space-y-3">
        <h2 id="knowledge-notes-heading" className="eyebrow">
          Notes
        </h2>
        <ConceptNotesTab concept={concept} onChanged={onChanged} />
      </section>

      <section aria-labelledby="knowledge-connections-heading" className="space-y-4">
        <h2 id="knowledge-connections-heading" className="eyebrow">
          How it connects
        </h2>
        <RouteRibbon concept={concept} tab="knowledge" />
        <ConceptConnections concept={concept} onChanged={onChanged} />
        <ConnectionAdder concept={concept} spaceConcepts={spaceConcepts} onAdded={onChanged} />
        <ConceptExpand concept={concept} onChanged={onChanged} />
      </section>

      <section aria-labelledby="knowledge-map-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="knowledge-map-heading" className="eyebrow">
            Where it sits
          </h2>
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            aria-expanded={showMap}
            className="min-h-[36px] text-sm text-muted-fg transition-colors hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {showMap ? 'Hide the map' : 'Show on a map'}
          </button>
        </div>
        {showMap && <WhereItSits concept={concept} spaceConcepts={spaceConcepts} onChanged={onChanged} />}
      </section>
    </div>
  );
}
