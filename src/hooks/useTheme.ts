import { useCallback, useEffect, useState } from "react";

export type Mode = "light" | "dark";

const STORAGE_KEY = "ar-theme";

function readMode(): Mode {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-mode");
  return attr === "light" ? "light" : "dark";
}

export function useTheme() {
  const [mode, setMode] = useState<Mode>("dark");

  useEffect(() => {
    setMode(readMode());
  }, []);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: Mode = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-mode", next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  return { mode, toggle };
}

/** Runs before hydration to prevent a theme flash. */
export const themeInitScript = `(function(){try{var m=localStorage.getItem('${STORAGE_KEY}');if(m!=='light'&&m!=='dark'){m=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-mode',m);}catch(e){document.documentElement.setAttribute('data-mode','dark');}})();`;
