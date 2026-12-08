import { useEffect, useState } from "react";

/**
 * Tracks which section the reader is on, using IntersectionObserver (no scroll-tied JS loops).
 *
 * A section counts as current while it crosses a thin "reading line" about a third of the way down
 * the screen. At the very top of the page that line is still on the hero, so a section that is only
 * peeking in at the bottom of the screen does not take over early.
 */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const crossing = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id);
          else crossing.delete(entry.target.id);
        }
        // Keep page order when two sections touch the line at once.
        const current = ids.find((id) => crossing.has(id)) ?? "";
        setActive(current);
      },
      { rootMargin: "-33% 0px -64% 0px", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  return active;
}
