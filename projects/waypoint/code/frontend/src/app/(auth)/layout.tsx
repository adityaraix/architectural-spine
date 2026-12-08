import type { ReactNode } from 'react';
import { Wordmark } from '@/components/layout/wordmark';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="fixed left-6 top-6 z-10 md:left-8 md:top-7">
        <Wordmark href="/login" />
      </div>
      {children}
    </>
  );
}
