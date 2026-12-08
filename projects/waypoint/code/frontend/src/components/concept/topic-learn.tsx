'use client';

import dynamic from 'next/dynamic';
import type { ConceptDetail } from '@/types/api';
import type { ConceptRef } from '@/lib/wikilinks';
import { Skeleton } from '@/components/ui/skeleton';
import { ConceptBrief } from './concept-brief';
import { ConceptBody } from './concept-overview';
import { ConceptExplain } from './concept-explain';
import { TopicPath } from './topic-path';

// The lesson, quiz and study material are the heaviest part of a topic, so they load when the topic opens.
const ConceptStudy = dynamic(() => import('./concept-study').then((m) => m.ConceptStudy), { loading: () => <Skeleton className="h-48 w-full" /> });

/**
 * Understand the topic: what it is, help in different words, a lesson with a quiz, the material you study from, and
 * your own explanation. Then where to go next.
 */
export function TopicLearn({ concept, concepts, onChanged }: { concept: ConceptDetail; concepts: ConceptRef[]; onChanged: () => void }) {
  return (
    <div className="space-y-10">
      <ConceptBrief concept={concept} onChanged={onChanged} />
      <ConceptExplain concept={concept} concepts={concepts} onChanged={onChanged} />
      <ConceptStudy concept={concept} concepts={concepts} onChanged={onChanged} />
      <ConceptBody concept={concept} concepts={concepts} onChanged={onChanged} />
      <div className="border-t border-border pt-6">
        <TopicPath concept={concept} tab="learn" heading="Where to next" />
      </div>
    </div>
  );
}
