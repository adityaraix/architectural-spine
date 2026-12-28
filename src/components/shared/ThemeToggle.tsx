import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { mode, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex size-11 items-center justify-center text-secondary-foreground transition-colors duration-200 hover:text-accent-text"
    >
      {mode === "dark" ? (
        <Sun className="size-4" strokeWidth={1.25} aria-hidden="true" />
      ) : (
        <Moon className="size-4" strokeWidth={1.25} aria-hidden="true" />
      )}
    </button>
  );
}
