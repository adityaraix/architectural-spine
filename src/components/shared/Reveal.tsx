import { useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface RevealProps {
  children: ReactNode;
  /** Stagger index, 80ms per step. */
  delayIndex?: number;
  step?: number;
  className?: string;
}

const HIDDEN = { opacity: 0, y: 8 };
const SHOWN = { opacity: 1, y: 0 };

/**
 * Purposeful entrance: signals that content has entered the reading flow.
 * Under reduced motion the content is shown at once, without movement. The same element is
 * rendered either way, so server and client markup always match.
 */
export function Reveal({ children, delayIndex = 0, step = 0.08, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={HIDDEN}
      animate={reduced || inView ? SHOWN : HIDDEN}
      transition={
        reduced
          ? { duration: 0 }
          : { duration: 0.4, delay: delayIndex * step, ease: [0.25, 0.46, 0.45, 0.94] }
      }
    >
      {children}
    </motion.div>
  );
}
