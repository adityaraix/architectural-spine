import Link from 'next/link';
import { Logo } from './logo';

/** The mark plus the name in dot-matrix capitals: the one place the brand shows. */
export function Wordmark({ href = '/today', className = '' }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 text-fg ${className}`} aria-label="Waypoint">
      <Logo size={26} />
      <span className="font-display text-[22px] font-bold leading-none tracking-wide">WAYPOINT</span>
    </Link>
  );
}
