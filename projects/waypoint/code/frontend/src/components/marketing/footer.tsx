import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { NAV_LINKS } from './landing-logic';
import { CONTAINER } from './shared';

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-12">
      <div className={`${CONTAINER} flex flex-col gap-10 sm:flex-row sm:justify-between`}>
        <div className="max-w-xs">
          <Link href="/" className="inline-flex items-center gap-2 rounded-sm text-fg" aria-label="Waypoint, back to the top">
            <Logo size={26} />
            <span className="font-display text-[22px] font-bold leading-none tracking-wide">WAYPOINT</span>
          </Link>
          <p className="mt-3 text-small text-muted-fg">Your personal learning and creation system.</p>
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-8">
          <nav aria-label="Product">
            <p className="eyebrow">Product</p>
            <ul className="mt-3 space-y-2 text-small">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="rounded-sm text-fg transition-colors hover:text-muted-fg">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Account">
            <p className="eyebrow">Account</p>
            <ul className="mt-3 space-y-2 text-small">
              <li>
                <Link href="/login" className="rounded-sm text-fg transition-colors hover:text-muted-fg">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="rounded-sm text-fg transition-colors hover:text-muted-fg">
                  Get started
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
