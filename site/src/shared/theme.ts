import { useCallback, useEffect, useState } from "react";
import type { Theme } from "@horizonloop/ui";

const KEY = "hz-site-theme";

/** Site-wide theme: public/theme-boot.js picks it before first paint (saved choice, else dark: the site is dark first); this keeps
 * <html data-site-theme> in step, and saves the choice only when the visitor toggles, so a visitor who never picks one has
 * nothing stored (the privacy page says so). Shared by the home page and kitchen sink. */
export function useSiteTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.siteTheme === "light" ? "light" : "dark"));
  useEffect(() => {
    document.documentElement.dataset.siteTheme = theme;
  }, [theme]);
  const choose = useCallback((t: Theme) => {
    setTheme(t);
    try { localStorage.setItem(KEY, t); } catch { /* private mode: the choice just isn't remembered */ }
  }, []);
  return [theme, choose];
}
