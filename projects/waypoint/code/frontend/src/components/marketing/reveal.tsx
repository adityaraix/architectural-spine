'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './marketing.css';

/**
 * Fades a block in the first time it scrolls into view. Without JavaScript, or under
 * prefers-reduced-motion, the content is simply visible: it is only ever hidden after
 * this effect has run and confirmed the visitor is happy with motion.
 */
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'article' }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'idle' | 'armed' | 'shown'>('idle');

  useEffect(() => {
    const el = ref.current;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduced || typeof IntersectionObserver === 'undefined') return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return; // already on screen: leave it visible, no flash
    setState('armed');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState('shown');
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Component = Tag as 'div';
  return (
    <Component
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`mk-reveal ${className}`}
      data-armed={state !== 'idle' ? 'true' : undefined}
      data-shown={state === 'shown' ? 'true' : undefined}
      style={{ '--mk-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Component>
  );
}
