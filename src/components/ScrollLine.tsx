import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { spineSections } from "@/data/navigation";
import { useActiveSection } from "@/hooks/useActiveSection";
import { cn } from "@/lib/utils";

const SECTION_LABELS: Record<(typeof spineSections)[number], string> = {
  hero: "INTRO",
  work: "WORK",
  capabilities: "CAPABILITIES",
  experience: "EXPERIENCE",
  contact: "CONTACT",
};

/**
 * A compact datum rail: scroll progress and section navigation share one
 * dedicated gutter, keeping the visual route away from page content.
 */
export function ScrollLine() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const active = useActiveSection(spineSections);

  return (
    <>
      <aside
        aria-label="Page progress"
        className="fixed bottom-6 right-3 top-24 z-30 hidden w-[148px] border-l border-hairline bg-background/92 backdrop-blur-[2px] xl:block"
      >
        <span className="label-mono absolute left-3 top-0 text-tertiary-foreground">
          DATUM / 01
        </span>

        <div className="absolute bottom-12 left-5 top-10 w-px bg-line-soft">
          <motion.div
            className="absolute inset-x-0 top-0 h-full origin-top bg-accent will-change-transform"
            style={reduced ? { scaleY: 1 } : { scaleY: progress }}
          />
        </div>

        <nav className="absolute bottom-12 left-0 right-0 top-10 flex flex-col justify-between py-1">
          {spineSections.map((id, index) => {
            const isActive = active === id;
            return (
              <a
                key={id}
                href={`#${id}`}
                aria-current={isActive ? "location" : undefined}
                aria-label={`Go to ${SECTION_LABELS[id].toLowerCase()}`}
                className={cn(
                  "group relative flex h-11 items-center pl-5 transition-colors duration-300 focus-visible:outline-offset-2",
                  isActive ? "text-accent-text" : "text-tertiary-foreground hover:text-accent-text",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[16px] size-[9px] rotate-45 border bg-background transition-all duration-300",
                    isActive
                      ? "scale-125 border-accent bg-accent"
                      : "scale-75 border-line-mid group-hover:scale-100 group-hover:border-accent",
                  )}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "ml-4 h-px transition-all duration-300",
                    isActive
                      ? "w-4 bg-accent"
                      : "w-2 bg-line-soft group-hover:w-4 group-hover:bg-accent",
                  )}
                />
                <span className="ml-2 min-w-0">
                  <span className="block font-mono text-[11px] leading-none font-medium">
                    {String(index + 1).padStart(2, "0")}
                    {isActive ? " / NOW" : ""}
                  </span>
                  <span
                    className={cn(
                      "mt-1 block font-mono text-[11px] leading-none transition-opacity duration-300",
                      isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    {SECTION_LABELS[id]}
                  </span>
                </span>
              </a>
            );
          })}
        </nav>

        <span className="label-mono absolute bottom-0 left-3 text-[11px] text-tertiary-foreground">
          SCROLL / TRACE
        </span>
      </aside>

      <nav
        aria-label="Page progress"
        className="fixed inset-x-0 top-14 z-40 border-y border-hairline bg-background/95 px-4 backdrop-blur-[2px] md:top-16 xl:hidden"
      >
        <div className="relative mx-auto flex h-9 max-w-[640px] items-center justify-between">
          <div className="absolute left-2 right-2 top-1/2 h-px -translate-y-1/2 bg-line-soft" />
          <motion.div
            aria-hidden="true"
            className="absolute left-2 right-2 top-1/2 h-px origin-left -translate-y-1/2 bg-accent"
            style={reduced ? { scaleX: 1 } : { scaleX: progress }}
          />
          {spineSections.map((id, index) => {
            const isActive = active === id;
            return (
              <a
                key={id}
                href={`#${id}`}
                aria-label={`Go to ${SECTION_LABELS[id].toLowerCase()}`}
                aria-current={isActive ? "location" : undefined}
                className="relative flex size-11 items-center justify-center"
              >
                <span
                  className={cn(
                    "flex size-5 rotate-45 items-center justify-center border border-line bg-background font-mono text-[11px] transition-all duration-300",
                    isActive && "scale-110 border-accent bg-accent-strong text-white",
                  )}
                >
                  <span className="-rotate-45">{index + 1}</span>
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
