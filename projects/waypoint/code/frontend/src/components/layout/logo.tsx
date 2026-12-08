/** The Waypoint mark: a W drawn as one route, starting at a stop and ending at the red signal dot. Ink follows the text colour. */
export function Logo({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path d="M5 9 L11.5 24 L16 14 L20.5 24 L25 12" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5" cy="9" r="2.4" fill="currentColor" />
      <circle cx="26" cy="8" r="4.6" fill="var(--color-signal)" />
      <circle cx="26" cy="8" r="1.6" fill="var(--color-bg, #fff)" />
    </svg>
  );
}
