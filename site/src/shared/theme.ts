import { useEffect, useState } from "react";
import type { Theme } from "@horizonloop/ui";

const KEY = "hz-site-theme";

/** Site-wide theme: public/theme-boot.js picks it before first paint (saved choice, else dark: the site is dark first); this keeps
 * <html data-site-theme> and the saved choice in step when the visitor toggles. Shared by the home page and kitchen sink. */
export function useSiteTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.siteTheme === "light" ? "light" : "dark"));
  useEffect(() => {
    document.documentElement.dataset.siteTheme = theme;
    try { localStorage.setItem(KEY, theme); } catch { /* private mode: the choice just isn't remembered */ }
  }, [theme]);
  return [theme, setTheme];
}
