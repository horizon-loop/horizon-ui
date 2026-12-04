import { Icons } from "@horizonloop/ui";
import { SiteChrome, siteHref } from "../shared/Chrome";
import type { SiteLink } from "../shared/Chrome";
import { Atmosphere, Horizon } from "../shared/Atmosphere";

/* /404.html: GitHub Pages serves it for any path that has no page, at that path, so every URL here is absolute
 * (the page type "notfound" makes siteHref root at "/"; site/vite.config.ts rewrites its asset URLs). */

const WAYS: { label: string; body: string; to: SiteLink }[] = [
  { label: "Components", body: "Every component, with props and live examples.", to: "components" },
  { label: "A2UI", body: "Agents reply in HorizonUI: samples and a playground.", to: "a2ui" },
  { label: "Agent Integrations", body: "The MCP server, the skill, the agent kit.", to: "agentSide" },
  { label: "Benchmark", body: "Which models write valid HorizonUI.", to: "bench" },
];

export function NotFound() {
  const path = typeof location === "undefined" ? "" : decodeURIComponent(location.pathname);
  return (
    <SiteChrome page="notfound">
      {(theme) => (
        <main className="nf-page">
          <Atmosphere theme={theme} horizon=".planet" />
          <header className="wrap nf-hero">
            <p className="eyebrow">Nothing lives past the horizon</p>
            <h1 className="display h1">404</h1>
            <p className="lede">There is no page at <code className="mono">{path}</code>. It may have moved, or the link has a typo.</p>
            <div className="ctas">
              <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href="/">Back home<Icons.ArrowRight aria-hidden="true" /></a>
              <a className="pill pill-key hz-key hz-focus-ring" href={siteHref("notfound", "docs")}>Open the docs</a>
            </div>
          </header>
          <div className="nf-ground"><Horizon /></div>
          <nav className="wrap nf-ways" aria-label="Where to go">
            {WAYS.map((w) => (
              <a key={w.label} className="cat" href={siteHref("notfound", w.to)}>
                <span className="top"><b>{w.label}</b><Icons.ArrowRight aria-hidden="true" /></span>
                <p>{w.body}</p>
              </a>
            ))}
          </nav>
        </main>
      )}
    </SiteChrome>
  );
}
