'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { askContext, frameQuestion } from '@/lib/ask-context';
import { OPEN_ASK_EVENT } from '@/lib/events';
import { pageContextFor } from '@/lib/page-context';
import { useSpaces } from '@/lib/space-context';
import { useAiStatus, useCompanion } from '@/lib/use-companion';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Conversation } from './conversation';

const ENTITY_PATH = { concept: 'concepts', goal: 'goals', project: 'projects' } as const;

/**
 * Ask, beside any page. It knows what you are looking at (a topic, a project, a goal, your week) and offers questions
 * that fit, answered from your own map, goals and recent work. Open it from the sidebar, the menu on a phone, a topic's
 * Ask button, or Cmd/Ctrl+J. The full-page Ask is still there for longer conversations.
 */
export function AskPanel() {
  const pathname = usePathname();
  const { space } = useSpaces();
  const ai = useAiStatus();
  const companion = useCompanion(space?.id);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const queued = useRef<string | null>(null);

  const ctx = useMemo(() => pageContextFor(pathname), [pathname]);
  const info = useMemo(() => askContext(ctx, title), [ctx, title]);

  // The name of the thing this page is about, so questions can say "Open chords" instead of "this topic".
  useEffect(() => {
    setTitle(null);
    if (!ctx.entity || !ctx.originId) return;
    let cancelled = false;
    api
      .get<{ title: string }>(`/${ENTITY_PATH[ctx.entity]}/${ctx.originId}`)
      .then((r) => !cancelled && setTitle(r.title))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ctx.entity, ctx.originId]);

  useEffect(() => {
    function onOpen(event: Event) {
      const message = (event as CustomEvent<{ message?: string }>).detail?.message;
      if (message) queued.current = message;
      setOpen(true);
    }
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener(OPEN_ASK_EVENT, onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_ASK_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // A question handed over by whoever opened the panel is asked once the panel is up and an AI service is known to be there.
  useEffect(() => {
    if (!open || ai.loading || !ai.connected || !queued.current) return;
    const message = queued.current;
    queued.current = null;
    void companion.send(message, frameQuestion(info.subject, message));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the panel opens or the status arrives
  }, [open, ai.loading, ai.connected]);

  return (
    <Dialog open={open} onClose={() => setOpen(false)} label={info.heading} size="md" placement="right" className="flex h-full flex-col overflow-hidden md:rounded-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--glass-edge)] px-5 py-4">
        <div className="min-w-0">
          <p className="eyebrow">Ask</p>
          <h2 className="truncate text-lg font-semibold tracking-tight text-fg">{info.heading}</h2>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Ask"
          className="-mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md text-muted-fg transition-colors hover:bg-muted hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <p className="mb-4 text-xs text-muted-fg">Answers come from your own map, goals and recent work. It can be wrong, so treat it as a suggestion. Nothing you type here is saved.</p>
        <Conversation
          companion={companion}
          connected={ai.connected}
          loadingStatus={ai.loading}
          starters={info.starters}
          tools={info.tools}
          frame={(message) => frameQuestion(info.subject, message)}
          onNavigate={() => setOpen(false)}
        />
      </div>
    </Dialog>
  );
}
