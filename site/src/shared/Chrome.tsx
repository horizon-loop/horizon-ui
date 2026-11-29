import type { ReactNode } from "react";
import { HorizonProvider, Icons, IconButton, Toaster } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { GitHubGlyph, Mark } from "./Mark";
import { useSiteTheme } from "./theme";

export const REPO = "https://github.com/horizon-loop/horizon-ui";
export const NPM = "https://www.npmjs.com/package/@horizonloop/ui";

/** Page frame shared by both pages: the provider (theme follows the toggle), sticky nav, footer and one Toaster.
 * Links are relative so the site works from / and /kitchensink/ on any host or sub-path (GitHub Pages). */
export function SiteChrome({ page, children }: { page: "home" | "kitchensink"; children: (theme: Theme) => ReactNode }) {
  const [theme, setTheme] = useSiteTheme();
  const root = page === "home" ? "./" : "../";
  const home = page === "home" ? "" : root;
  return (
    <HorizonProvider theme={theme} className="site">
      <nav className="nav">
        <div className="wrap">
          <a className="brand" href={root}><Mark size={30} />HorizonUI <small>v0.2</small></a>
          <div className="links">
            <a className="navlink opt" href={`${home}#tactile`}>Tactile</a>
            <a className="navlink opt" href={`${home}#platforms`}>Platforms</a>
            <a className="navlink opt" href={`${home}#ai`}>AI kit</a>
            <a className="navlink opt" href={`${home}#install`}>Install</a>
            <a className="navlink" href={`${root}kitchensink/`} aria-current={page === "kitchensink" ? "page" : undefined}>Kitchen sink</a>
            <IconButton
              variant="ghost"
              label={theme === "dark" ? "Switch to light" : "Switch to dark"}
              icon={theme === "dark" ? <Icons.Sun /> : <Icons.Moon />}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            />
            <a className="hz-key keylink" href={REPO} aria-label="GitHub"><GitHubGlyph size={15} /><span className="label">GitHub</span></a>
          </div>
        </div>
      </nav>
      {children(theme)}
      <footer className="foot">
        <div className="wrap">
          <span>HorizonUI · Apache-2.0 · © 2026 HorizonLoop SRL</span>
          <span className="links">
            <a href={REPO}>GitHub</a>
            <a href={NPM}>npm</a>
            <a href={`${root}kitchensink/`}>Kitchen sink</a>
            <a href={`${REPO}#readme`}>Docs</a>
          </span>
        </div>
      </footer>
      <Toaster />
    </HorizonProvider>
  );
}
