import { useEffect, useRef } from "react";

/**
 * A faint "X 0412 / Y 0238" coordinate readout that follows the pointer inside one section.
 * Desktop with a fine pointer only; skipped on touch devices and under reduced motion.
 * Updates the DOM directly (no React state) and at most once per frame.
 */
export function CursorReadout({ targetId }: { targetId: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = document.getElementById(targetId);
    const out = ref.current;
    if (!fine.matches || reduced.matches || !target || !out) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, "0");
    const paint = () => {
      frame = 0;
      out.textContent = `X ${pad(x)} / Y ${pad(y)}`;
    };
    const onMove = (e: PointerEvent) => {
      const r = target.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      out.style.opacity = "1";
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      out.style.opacity = "0";
    };
    target.addEventListener("pointermove", onMove, { passive: true });
    target.addEventListener("pointerleave", onLeave);
    return () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetId]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="label-mono pointer-events-none fixed bottom-6 left-1/2 hidden -translate-x-1/2 text-tertiary-foreground transition-opacity duration-300 md:block"
    />
  );
}
