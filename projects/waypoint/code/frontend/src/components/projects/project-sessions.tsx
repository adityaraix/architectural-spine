'use client';

import Link from 'next/link';
import { describeSession, relativeDay } from '@/lib/home';
import type { PracticeSession, Space } from '@/types/api';
import { SessionLogForm } from '@/components/common/session-log-form';
import { Card } from '@/components/ui/card';

export function ProjectSessions({ projectId, space, sessions, onLogged }: { projectId: string; space: Pick<Space, 'id' | 'settings'>; sessions: PracticeSession[]; onLogged: () => void }) {
  return (
    <section aria-labelledby="project-sessions" className="space-y-3">
      <h2 id="project-sessions" className="eyebrow">
        Sessions
      </h2>
      <SessionLogForm
        spaceId={space.id}
        projectId={projectId}
        title="I just worked on this project"
        pickTopics
        sessionFields={space.settings.sessionFields ?? []}
        onLogged={onLogged}
      />
      <Card className="space-y-2">
        <h3 className="text-small font-medium text-fg">Recent sessions</h3>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-fg">Nothing logged yet.</p>
        ) : (
          <ul className="space-y-1">
            {sessions.map((s) => {
              const line = describeSession(s);
              return (
                <li key={s.id} className="break-words text-sm text-fg">
                  {line.verb} {line.subject} <span className="text-muted-fg">· {line.minutes} min · {relativeDay(s.occurredAt)}</span>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/history" className="inline-flex min-h-[44px] items-center text-sm text-fg underline underline-offset-2">
          See all in History
        </Link>
      </Card>
    </section>
  );
}
