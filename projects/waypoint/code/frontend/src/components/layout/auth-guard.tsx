'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/use-session';
import { useDefaultSpace } from '@/lib/use-default-space';

export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, loading: sessionLoading } = useSession();
  const { space, loading: spaceLoading } = useDefaultSpace();
  const router = useRouter();

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!spaceLoading && !space) {
      router.replace('/setup');
    }
  }, [sessionLoading, user, spaceLoading, space, router]);

  if (sessionLoading || !user || spaceLoading || !space) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-muted-fg">Loading...</div>;
  }

  return <>{children}</>;
}
