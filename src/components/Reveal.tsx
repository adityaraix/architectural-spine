import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

interface RevealProps {
  children: ReactNode;
  /** Stagger index — 80ms per step. */
  delayIndex?: number;
  step?: number;
  axis?: "x" | "y";
  className?: string;
  as?: "div" | "li" | "article" | "section";
}

/**
 * Purposeful entrance: signals that content has entered the reading flow.
 * Fully disabled (content immediately visible) under reduced motion.
 */
export function Reveal({
  children,
  delayIndex = 0,
  step = 0.08,
  axis = "x",
  className,
  as = "div",
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const MotionTag = motion[as] as typeof motion.div;

  if (reduced) {
    const Tag = as;
    return (
      <Tag ref={ref as never} className={className}>
        {children}
      </Tag>
    );
  }

  const offset = axis === "x" ? { y: 8 } : { y: 8 };

  return (
    <MotionTag
      ref={ref}
      className={className}
      initial={{ opacity: 0, ...offset }}
      animate={inView ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...offset }}
      transition={{
        duration: 0.4,
        delay: delayIndex * step,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    >
      {children}
    </MotionTag>
  );
}
