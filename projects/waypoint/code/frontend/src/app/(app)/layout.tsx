import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/layout/auth-guard';
import { AppShell } from '@/components/layout/app-shell';
import { SpaceProvider } from '@/lib/space-context';
import { ToastProvider } from '@/components/ui/toast';
import { ConfirmProvider } from '@/components/ui/confirm';
import { DockProvider } from '@/lib/dock-context';
import { SidebarProvider } from '@/lib/sidebar-context';

// The space context sits above the guard because the guard itself needs to know whether
// the person has any space yet (and sends them to set one up if not).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SpaceProvider>
      <ToastProvider>
        <ConfirmProvider>
          <DockProvider>
            <SidebarProvider>
              <AuthGuard>
                <AppShell>{children}</AppShell>
              </AuthGuard>
            </SidebarProvider>
          </DockProvider>
        </ConfirmProvider>
      </ToastProvider>
    </SpaceProvider>
  );
}
