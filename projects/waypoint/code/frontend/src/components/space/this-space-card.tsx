'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { cleanProfile, isProfileEmpty } from '@/lib/learner-profile';
import { useSpaces } from '@/lib/space-context';
import type { LearnerProfile, SessionField } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SessionFieldsEditor } from '@/components/common/session-fields-editor';
import { ProfileFields } from './profile-fields';

/** The open space: its name, label, session stats and learner profile, saved together with one button. */
export function ThisSpaceCard() {
  const { space, loading, refresh } = useSpaces();
  const [name, setName] = useState('');
  const [domainKey, setDomainKey] = useState('');
  const [fields, setFields] = useState<SessionField[]>([]);
  const [profile, setProfile] = useState<LearnerProfile>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!space) return;
    setName(space.name);
    setDomainKey(space.domainKey);
    setFields(space.settings.sessionFields ?? []);
    setProfile(space.settings.profile ?? {});
  }, [space]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!space || !name.trim()) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await api.patch(`/spaces/${space.id}`, {
        name: name.trim(),
        domainKey: domainKey.trim() || 'general',
        sessionFields: fields,
        profile: isProfileEmpty(profile) ? null : cleanProfile(profile),
      });
      await refresh();
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save. Your changes are still here, so try again.');
    } finally {
      setSaving(false);
    }
  }

  const dirty = () => setSaved(false);

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h3 className="eyebrow">This space{space ? `: ${space.name}` : ''}</h3>
        <p className="text-sm text-muted-fg">Changes here apply to the space that is open now. Deleting a space is in the list above.</p>
      </div>
      {loading || !space ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <form onSubmit={save} className="space-y-5">
          <Input label="Name" value={name} onChange={(e) => { setName(e.target.value); dirty(); }} required />
          <Input label="Topic (label)" value={domainKey} onChange={(e) => { setDomainKey(e.target.value); dirty(); }} placeholder="e.g. music, running, soft-skills" />
          <div>
            <p className="mb-2 text-sm font-medium text-fg">Custom stats tracked in sessions</p>
            <SessionFieldsEditor fields={fields} onChange={(next) => { setFields(next); dirty(); }} />
          </div>
          <fieldset className="space-y-3 border-t border-border pt-4">
            <legend className="text-sm font-medium text-fg">About your learning</legend>
            <p className="text-sm text-muted-fg">What you are after and how you like to learn. It shapes your starting map, which parts of a topic to start with, and how long Today’s suggestions are. All optional.</p>
            <ProfileFields value={profile} onChange={(next) => { setProfile(next); dirty(); }} />
          </fieldset>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <Button type="submit" variant="secondary" className="min-h-10" disabled={saving || !name.trim()}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <span role="status" aria-live="polite" className="text-sm text-success">
              {saved ? 'Saved' : ''}
            </span>
          </div>
        </form>
      )}
    </Card>
  );
}
