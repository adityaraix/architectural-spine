import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { menuSections, menuSectionIds } from "@/config/sections";
import { useActiveSection } from "@/hooks/useActiveSection";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { cn } from "@/lib/utils";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const active = useActiveSection(menuSectionIds);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu: focus moves in, Tab stays inside (trigger + links), Escape closes and focus
  // returns to the trigger.
  useEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!menu || !trigger) return;
    const focusables = () => [
      trigger,
      ...Array.from(menu.querySelectorAll<HTMLElement>("a[href]")),
    ];
    focusables()[1]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.contains(t) && !trigger.contains(t)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300 ease-[var(--ease-arch)]",
        scrolled
          ? "border-b border-hairline bg-background/95 backdrop-blur-[2px]"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 md:h-16 md:px-8">
        <a
          href="#top"
          className="label-mono inline-flex min-h-11 items-center text-foreground transition-colors hover:text-accent-text"
        >
          <span aria-hidden="true" className="mr-3 size-2 rotate-45 bg-accent" />
          <span className="hidden sm:inline">Aditya Rai</span>
          <span className="sm:hidden">A. Rai</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {menuSections.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={active === item.id ? "true" : undefined}
              className={cn(
                "text-[14px] tracking-[0.04em] transition-colors",
                active === item.id
                  ? "text-foreground underline decoration-accent decoration-2 underline-offset-[10px]"
                  : "text-secondary-foreground hover:text-foreground",
              )}
            >
              {item.label.toUpperCase()}
            </a>
          ))}
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex size-11 items-center justify-center text-foreground transition-colors hover:text-accent-text"
          >
            {open ? (
              <X className="size-5" strokeWidth={1.25} aria-hidden="true" />
            ) : (
              <Menu className="size-5" strokeWidth={1.25} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        ref={menuRef}
        hidden={!open}
        className="border-t border-hairline bg-background md:hidden"
      >
        <nav aria-label="Mobile" className="mx-auto max-w-[1200px] px-4 py-2">
          <ul>
            {menuSections.map((item) => (
              <li key={item.id} className="border-b border-hairline last:border-b-0">
                <a
                  href={`#${item.id}`}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex h-12 items-center text-[14px] tracking-[0.04em]",
                    active === item.id ? "text-foreground" : "text-secondary-foreground",
                  )}
                >
                  {item.label.toUpperCase()}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
