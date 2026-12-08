'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { cleanProfile, isProfileEmpty } from '@/lib/learner-profile';
import { useSpaces } from '@/lib/space-context';
import type { LearnerProfile } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProfileFields } from './profile-fields';

/** The same questions as setup, editable later. It shapes the starting map, the suggested modules and how long Today's suggestions are. */
export function ProfileCard() {
  const { space, refresh } = useSpaces();
  const [profile, setProfile] = useState<LearnerProfile>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (space) setProfile(space.settings.profile ?? {});
  }, [space]);

  if (!space) return null;

  async function save() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await api.patch(`/spaces/${space!.id}`, { profile: isProfileEmpty(profile) ? null : cleanProfile(profile) });
      await refresh();
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save that.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="eyebrow">About your learning</h2>
        <p className="text-sm text-muted-fg">What you are after and how you like to learn. It shapes your starting map, which parts of a topic to start with, and how long Today’s suggestions are. All optional.</p>
      </div>
      <ProfileFields value={profile} onChange={(next) => { setProfile(next); setSaved(false); }} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
        {saved && <span className="text-sm text-success" role="status">Saved</span>}
      </div>
    </Card>
  );
}
