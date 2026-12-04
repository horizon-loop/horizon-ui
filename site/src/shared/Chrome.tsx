import { Fragment, useEffect } from "react";
import type { ReactNode } from "react";
import { DropdownMenu, HorizonProvider, IconButton, Icons, SegmentedControl, Toaster } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { Mark } from "./Mark";
import { useSiteTheme } from "./theme";
import { startTelemetry } from "./telemetry";
// The published package version; Vite keeps only this field of package.json in the bundle.
import { version as VERSION } from "../../../package.json";

startTelemetry();   // once per page load: every page renders SiteChrome

const REPO = "https://github.com/horizon-loop/horizon-ui";
/** HorizonLoop builds HorizonUI; the header and footer point at its page for it. */
const HORIZONLOOP = "https://horizonloop.com/products/horizonui/";

/** Every place the site links to, in one table. Paths are relative to the site root, `#…` are anchors on the home page,
 * the rest are absolute. The docs app routes with hashes (docs/#/components/toolbar), so its deep links work on any static host. */
export const SITE_LINKS = {
  docs: "docs/",
  components: "docs/#/components",
  kitchensink: "kitchensink/",
  privacy: "privacy/",
  a2ui: "a2ui/",
  catalog: "a2ui/v1/catalog.json",
  install: "install.md",
  agents: "agents/",
  bench: "a2ui/bench/",
  agentSide: "a2ui/agents/",
  showcase: "#showcase",
  runtimes: "#runtimes",
  github: REPO,
  changelog: `${REPO}/releases`,
  release: `${REPO}/releases/tag/v${VERSION}`,
  gpui: "https://github.com/horizon-loop/horizon-gpui",
  mobile: "https://github.com/horizon-loop/horizon-native",
  zgx: "https://github.com/horizon-loop/horizon-zgx",
  llms: "llms.txt",
  license: `${REPO}/blob/main/LICENSE`,
} as const;
export type SiteLink = keyof typeof SITE_LINKS;

export { VERSION };
/** The release line shown in the header and the hero, e.g. "v0.2": web and native ship their patches separately. */
export const RELEASE_LINE = `v${VERSION.split(".").slice(0, 2).join(".")}`;
export type Page = "home" | "kitchensink" | "docs" | "a2ui" | "privacy" | "agents" | "bench" | "agent-side";
/** Pages under /a2ui/ (the benchmark, the agent side) sit one folder deeper than the rest. */
const NESTED: Page[] = ["bench", "agent-side"];
/** The way back to the site root from a page. */
const rootOf = (page: Page) => (page === "home" ? "./" : NESTED.includes(page) ? "../../" : "../");
/** Which nav link is lit: the page's own (the agent integrations page is "agentSide"). */
const isCurrent = (page: Page, to: SiteLink) => page === to || (to === "agentSide" && page === "agent-side");

const NAV: { label: string; to: SiteLink }[] = [
  { label: "Showcase", to: "showcase" },
  { label: "Platforms", to: "runtimes" },
  { label: "Components", to: "components" },
  { label: "Docs", to: "docs" },
  { label: "A2UI", to: "a2ui" },
  { label: "Integrations", to: "agentSide" },
  { label: "Benchmark", to: "bench" },
  { label: "GitHub", to: "github" },
];
/** The footer's columns: the site, the libraries per runtime, what agents read, and the legal pages. */
const FOOTER: { title: string; links: { label: string; to: SiteLink }[] }[] = [
  { title: "Library", links: [
    { label: "Docs", to: "docs" },
    { label: "Components", to: "components" },
    { label: "Kitchen sink", to: "kitchensink" },
    { label: "A2UI", to: "a2ui" },
    { label: "Agent integrations", to: "agentSide" },
    { label: "Changelog", to: "changelog" },
  ] },
  { title: "Source", links: [
    { label: "horizon-ui · React", to: "github" },
    { label: "horizon-native · Compose, SwiftUI", to: "mobile" },
    { label: "horizon-gpui · Rust", to: "gpui" },
    { label: "horizon-zgx · Luau", to: "zgx" },
  ] },
  { title: "For agents", links: [
    { label: "Agents page", to: "agents" },
    { label: "install.md", to: "install" },
    { label: "llms.txt", to: "llms" },
    { label: "A2UI catalog", to: "catalog" },
    { label: "A2UI benchmark", to: "bench" },
  ] },
  { title: "Legal", links: [
    { label: "Privacy", to: "privacy" },
    { label: "License", to: "license" },
  ] },
];

/** Resolves a SITE_LINKS entry (plus an optional anchor) for a page. Links stay relative, so the site works from /,
 * /kitchensink/, /docs/ and /a2ui/ on any host or sub-path (GitHub Pages). */
export function siteHref(page: Page, to: SiteLink, hash = ""): string {
  const target = SITE_LINKS[to] + hash;
  if (/^https?:/.test(target)) return target;
  const root = rootOf(page);
  if (target.startsWith("#")) return page === "home" ? target : root + target;
  return root + target;
}

/** GitHub's mark (the Octicon), in currentColor. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** Arriving with an anchor (../#showcase from /a2ui/): the browser looks for the target before React has rendered it,
 * so nothing scrolls. Once the page has rendered and its fonts have settled, jump to the target, then once more after
 * the late layout (measured stages, live panels) has moved it. The docs app routes with `#/…` and handles its own. */
function useHashOnLoad() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id || id.startsWith("/")) return;
    const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
    let late: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    // Stop correcting as soon as the reader scrolls on their own.
    const stop = () => { stopped = true; clearTimeout(late); };
    addEventListener("wheel", stop, { once: true, passive: true });
    addEventListener("touchmove", stop, { once: true, passive: true });
    void (document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(() => {
      if (stopped) return;
      jump();
      late = setTimeout(() => { if (!stopped) jump(); }, 700);
    }));
    return () => { stop(); removeEventListener("wheel", stop); removeEventListener("touchmove", stop); };
  }, []);
}

/** Page frame shared by every page: the provider (theme follows the switch), nav, footer and one Toaster. The docs nav
 * carries a search key (`search`) after the brand and drops its own Docs link. */
export function SiteChrome({ page, search, children }: { page: Page; search?: ReactNode; children: (theme: Theme) => ReactNode }) {
  const [theme, setTheme] = useSiteTheme();
  useHashOnLoad();
  const docs = page === "docs";
  // GitHub stands alone at the bar's end, with its mark, on every width.
  const links = NAV.filter((l) => !(docs && l.to === "docs") && l.to !== "github");
  return (
    <HorizonProvider theme={theme} className={`site pg-${page}`}>
      <nav className="nav">
        <a className="hl-crumb" href={HORIZONLOOP} aria-label="Built by HorizonLoop"><span className="hl-logo" /></a>
        <span className="hl-crumb-sep" aria-hidden="true">/</span>
        <a className="brand" href={rootOf(page)}><Mark size={docs ? 26 : 28} />HorizonUI{docs && <em>Docs</em>}</a>
        {search}
        <div className="navlinks">
          {links.map((l) => l.to === "a2ui" ? (
            // A2UI closes the links, set apart by a dot and lit in the AI hues: the new thing.
            <Fragment key={l.label}>
              <span className="navsep" aria-hidden="true">·</span>
              <a className="navlink nav-ai" href={siteHref(page, l.to)} aria-current={isCurrent(page, l.to) ? "page" : undefined}><Icons.Sparkles aria-hidden="true" />{l.label}</a>
            </Fragment>
          ) : (
            <a key={l.label} className="navlink" href={siteHref(page, l.to)} aria-current={isCurrent(page, l.to) ? "page" : undefined}>{l.label}</a>
          ))}
        </div>
        <div className="navend">
          <a className="navlink navgh" href={siteHref(page, "github")} aria-label="HorizonUI on GitHub"><GitHubMark /><span>GitHub</span></a>
          <span className="ver">{RELEASE_LINE}</span>
          <SegmentedControl
            aria-label="Theme"
            size={docs ? "sm" : "md"}
            className="theme-toggle"
            value={theme}
            onValueChange={(v) => setTheme(v as Theme)}
            options={[
              { value: "light", icon: <Icons.Sun aria-hidden="true" />, label: <span className="sr-only">Light</span> },
              { value: "dark", icon: <Icons.Moon aria-hidden="true" />, label: <span className="sr-only">Dark</span> },
            ]}
          />
          {/* Narrow screens: the links fold into this menu. */}
          <span className="navmenu">
            <DropdownMenu
              align="end"
              trigger={<IconButton variant="ghost" size={docs ? "sm" : "md"} icon={<Icons.Menu />} label="Menu" tooltip={false} />}
              items={links.map((l) => ({
                id: l.to,
                label: l.label,
                icon: isCurrent(page, l.to) ? <Icons.Check /> : undefined,
                onSelect: () => { window.location.href = siteHref(page, l.to); },
              }))}
            />
          </span>
        </div>
      </nav>
      {children(theme)}
      <footer className="foot">
        <div className="foot-main">
          <div className="foot-brand">
            <a className="brand" href={rootOf(page)}><Mark size={26} />HorizonUI<span className="ver">{RELEASE_LINE}</span></a>
            <p>Agentic-first tactile UI for AI agents, IDEs and dense tools: one token set on the web, Android, iOS, macOS, Windows and Linux.</p>
            <a className="endorse" href={HORIZONLOOP}>a <span className="hl-logo" role="img" aria-label="HorizonLoop" /> project</a>
          </div>
          <nav className="foot-cols" aria-label="Footer">
            {FOOTER.map((col) => (
              <div key={col.title} className="foot-col">
                <b>{col.title}</b>
                <ul>
                  {col.links.map((l) => <li key={l.label}><a href={siteHref(page, l.to)}>{l.label}</a></li>)}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="foot-base">
          <span>© {new Date().getFullYear()} HorizonLoop SRL · Apache-2.0</span>
          <span>Built with HorizonUI on React 19, Tailwind 4 and Radix</span>
        </div>
      </footer>
      <Toaster />
    </HorizonProvider>
  );
}
