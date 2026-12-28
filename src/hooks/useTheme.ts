import { useCallback, useSyncExternalStore } from "react";

export type Mode = "light" | "dark";

const STORAGE_KEY = "ar-theme";

/** The `data-mode` attribute on <html> is the single source of truth for the theme. */
function readMode(): Mode {
  return document.documentElement.getAttribute("data-mode") === "light" ? "light" : "dark";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-mode"] });
  return () => observer.disconnect();
}

/** Every caller reads the same attribute, so all theme toggles on a page stay in step. */
export function useTheme() {
  const mode = useSyncExternalStore<Mode>(subscribe, readMode, () => "dark");

  const toggle = useCallback(() => {
    const next: Mode = readMode() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-mode", next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  return { mode, toggle };
}

/** Runs before hydration to prevent a theme flash. */
export const themeInitScript = `(function(){try{var m=localStorage.getItem('${STORAGE_KEY}');if(m!=='light'&&m!=='dark'){m='dark';}document.documentElement.setAttribute('data-mode',m);}catch(e){document.documentElement.setAttribute('data-mode','dark');}})();`;
