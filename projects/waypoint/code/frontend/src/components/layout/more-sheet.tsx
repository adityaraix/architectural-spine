'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDock } from '@/lib/dock-context';
import { openAskPanel } from '@/lib/events';
import { logout } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { SpaceSwitcher } from './space-switcher';

export function MoreSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dock = useDock();

  async function handleLogout() {
    await logout();
    router.push('/login');
    router.refresh();
  }

  return (
    <Dialog open onClose={onClose} label="More" size="md" placement="bottom" className="space-y-1 p-3 md:hidden">
        <div className="px-3 pb-2">
          <p className="mb-1 text-xs text-muted-fg">Space</p>
          <SpaceSwitcher onChosen={onClose} />
        </div>
        <button
          type="button"
          onClick={() => {
            onClose();
            openAskPanel();
          }}
          className="glass-row block min-h-[44px] w-full rounded-2xl px-3 py-3 text-left text-fg transition-colors"
        >
          Ask about this page
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            dock.setOpen(true);
          }}
          className="glass-row block w-full rounded-2xl px-3 py-3 text-left text-fg transition-colors"
        >
          Side notes
        </button>
        <Link href="/settings" onClick={onClose} className="glass-row block rounded-2xl px-3 py-3 text-fg transition-colors">
          Settings
        </Link>
        <div className="px-3 pt-2">
          <ThemeToggle />
        </div>
        <div className="pt-2">
          <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
    </Dialog>
  );
}
