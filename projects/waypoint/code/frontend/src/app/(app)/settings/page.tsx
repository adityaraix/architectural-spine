'use client';

import { useCallback, useEffect, useState } from 'react';
import { SpacesManager } from '@/components/space/spaces-manager';
import { ThisSpaceCard } from '@/components/space/this-space-card';
import { ApiKeysCard } from '@/components/ai/api-keys-card';
import { SecurityCard } from '@/components/account/security-card';
import { SectionNav } from '@/components/settings/section-nav';
import { DEFAULT_SECTION, SECTIONS, sectionFromHash, type SectionId } from '@/components/settings/sections';
import { ContextLinkCard } from '@/components/settings/context-link-card';
import { AiUsageCard } from '@/components/settings/ai-usage-card';
import { AiLogLink } from '@/components/settings/ai-log-link-card';
import { FilesCard } from '@/components/settings/files-card';
import { ExportCard } from '@/components/settings/export-card';
import { DangerZone } from '@/components/settings/danger-zone';
import { PreferencesCards } from '@/components/settings/preferences-cards';

function Panel({ id, children }: { id: SectionId; children: React.ReactNode }) {
  const section = SECTIONS.find((s) => s.id === id)!;
  return (
    <section aria-labelledby="settings-section-title" className="min-w-0 flex-1 space-y-4">
      <div>
        <h2 id="settings-section-title" className="text-lg font-semibold text-fg">
          {section.label}
        </h2>
        <p className="text-sm text-muted-fg">{section.blurb}</p>
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const [active, setActive] = useState<SectionId>(DEFAULT_SECTION);

  // The hash is the source of truth so a section can be linked to (/settings#ai) and Back works.
  useEffect(() => {
    const sync = () => setActive(sectionFromHash(window.location.hash));
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const select = useCallback((id: SectionId) => {
    setActive(id);
    try {
      window.history.pushState(null, '', `#${id}`);
    } catch {
      /* the section still switches without a history entry */
    }
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-title leading-none text-fg">Settings</h1>
      <div className="flex flex-col gap-5 md:flex-row md:gap-8">
        <SectionNav active={active} onSelect={select} />
        <Panel id={active}>
          {active === 'spaces' && (
            <>
              <SpacesManager />
              <ThisSpaceCard />
              <ContextLinkCard />
            </>
          )}
          {active === 'ai' && (
            <>
              <ApiKeysCard />
              <AiUsageCard />
              <AiLogLink />
            </>
          )}
          {active === 'account' && <SecurityCard />}
          {active === 'data' && (
            <>
              <FilesCard />
              <ExportCard />
              <DangerZone />
            </>
          )}
          {active === 'preferences' && <PreferencesCards />}
        </Panel>
      </div>
    </div>
  );
}
