'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import { packForDomain, type PackSummary } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChordLookup } from '@/components/tools/chord-lookup';
import { Fretboard } from '@/components/tools/fretboard';
import { Metronome } from '@/components/tools/metronome';
import { PracticeTimer } from '@/components/tools/practice-timer';
import { PageSkeleton } from '@/components/ui/skeleton';

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="eyebrow">{title}</h2>
        {hint && <p className="text-xs text-muted-fg">{hint}</p>}
      </div>
      {children}
    </Card>
  );
}

/**
 * Practice tools. The timer is for everyone; the others appear only for a
 * domain whose template includes them (music, today).
 */
export default function ToolsPage() {
  const { space, loading } = useDefaultSpace();
  const [packs, setPacks] = useState<PackSummary[] | null>(null);
  const [packsFailed, setPacksFailed] = useState(false);

  const loadPacks = useCallback(() => {
    setPacksFailed(false);
    api
      .get<PackSummary[]>('/packs', { keepMs: 300_000 })
      .then(setPacks)
      .catch(() => {
        setPacks([]);
        setPacksFailed(true);
      });
  }, []);

  useEffect(loadPacks, [loadPacks]);

  if (loading || !space || !packs) return <PageSkeleton />;

  const tools = packForDomain(packs, space.domainKey)?.tools ?? ['timer'];
  const has = (tool: PackSummary['tools'][number]) => tools.includes(tool);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title leading-none text-fg">Tools</h1>
        <p className="text-sm text-muted-fg">Small helpers for practising{space.name ? ` in ${space.name}` : ''}.</p>
      </div>

      {packsFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4 text-sm text-fg">
          <span>Could not load the music tools, so only the timer is shown.</span>
          <Button variant="secondary" onClick={loadPacks} className="min-h-[44px]">
            Retry
          </Button>
        </div>
      )}

      <Section title="Practice timer" hint="Time a session, then log it in one step.">
        <PracticeTimer space={space} />
      </Section>

      {has('metronome') && (
        <Section title="Metronome" hint="Steady clicks that stay in time. Change the tempo while it plays.">
          <Metronome />
        </Section>
      )}

      {has('fretboard') && (
        <Section title="Scales on the fretboard" hint="See where a scale lives on the neck, in any key and tuning.">
          <Fretboard />
        </Section>
      )}

      {has('chords') && (
        <Section title="Chord diagrams" hint="Look one up, or build your own. You can also draw chords inside a note with a chord code block.">
          <ChordLookup />
        </Section>
      )}
    </div>
  );
}
