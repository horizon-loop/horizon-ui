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
  showcase: "#showcase",
  runtimes: "#runtimes",
  github: REPO,
  changelog: `${REPO}/releases`,
  release: `${REPO}/releases/tag/v${VERSION}`,
  gpui: "https://github.com/horizon-loop/horizon-gpui",
  mobile: "https://github.com/horizon-loop/horizon-native",
} as const;
export type SiteLink = keyof typeof SITE_LINKS;

export { VERSION };
/** The release line shown in the header and the hero, e.g. "v0.2": web and native ship their patches separately. */
export const RELEASE_LINE = `v${VERSION.split(".").slice(0, 2).join(".")}`;
export type Page = "home" | "kitchensink" | "docs" | "a2ui" | "privacy";

const NAV: { label: string; to: SiteLink }[] = [
  { label: "A2UI", to: "a2ui" },
  { label: "Components", to: "components" },
  { label: "Showcase", to: "showcase" },
  { label: "Platforms", to: "runtimes" },
  { label: "Docs", to: "docs" },
  { label: "GitHub", to: "github" },
];
const FOOTER: { label: string; to: SiteLink }[] = [
  { label: "Docs", to: "docs" },
  { label: "Kitchen sink", to: "kitchensink" },
  { label: "A2UI", to: "a2ui" },
  { label: "Changelog", to: "changelog" },
  { label: "horizon-gpui", to: "gpui" },
  { label: "horizon-native", to: "mobile" },
  { label: "GitHub", to: "github" },
  { label: "Privacy", to: "privacy" },
];

/** Resolves a SITE_LINKS entry (plus an optional anchor) for a page. Links stay relative, so the site works from /,
 * /kitchensink/, /docs/ and /a2ui/ on any host or sub-path (GitHub Pages). */
export function siteHref(page: Page, to: SiteLink, hash = ""): string {
  const target = SITE_LINKS[to] + hash;
  if (/^https?:/.test(target)) return target;
  const root = page === "home" ? "./" : "../";
  if (target.startsWith("#")) return page === "home" ? target : root + target;
  return root + target;
}

/** Page frame shared by every page: the provider (theme follows the switch), nav, footer and one Toaster. The docs nav
 * carries a search key (`search`) after the brand and drops its own Docs link. */
export function SiteChrome({ page, search, children }: { page: Page; search?: ReactNode; children: (theme: Theme) => ReactNode }) {
  const [theme, setTheme] = useSiteTheme();
  const docs = page === "docs";
  const links = NAV.filter((l) => !(docs && l.to === "docs"));
  return (
    <HorizonProvider theme={theme} className={`site pg-${page}`}>
      <nav className="nav">
        <a className="hl-crumb" href={HORIZONLOOP} aria-label="Built by HorizonLoop"><span className="hl-logo" /></a>
        <span className="hl-crumb-sep" aria-hidden="true">/</span>
        <a className="brand" href={page === "home" ? "./" : "../"}><Mark size={docs ? 26 : 28} />HorizonUI{docs && <em>Docs</em>}</a>
        {search}
        <div className="navlinks">
          {links.map((l) => (
            <a key={l.label} className="navlink" href={siteHref(page, l.to)} aria-current={page === l.to ? "page" : undefined}>{l.label}</a>
          ))}
        </div>
        <div className="navend">
          <span className="ver">{RELEASE_LINE}</span>
          <SegmentedControl
            aria-label="Theme"
            size={docs ? "sm" : "md"}
            value={theme}
            onValueChange={(v) => setTheme(v as Theme)}
            options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
          />
          {/* Narrow screens: the links fold into this menu. */}
          <span className="navmenu">
            <DropdownMenu
              align="end"
              trigger={<IconButton variant="ghost" size={docs ? "sm" : "md"} icon={<Icons.Menu />} label="Menu" tooltip={false} />}
              items={links.map((l) => ({
                id: l.to,
                label: l.label,
                icon: page === l.to ? <Icons.Check /> : undefined,
                onSelect: () => { window.location.href = siteHref(page, l.to); },
              }))}
            />
          </span>
        </div>
      </nav>
      {children(theme)}
      <footer className="foot">
        <b>HorizonUI</b>
        <a className="endorse" href={HORIZONLOOP}>a <span className="hl-logo" role="img" aria-label="HorizonLoop" /> project</a>
        <span>Apache-2.0 · React 19, Tailwind 4, Radix</span>
        <span className="footlinks">
          {FOOTER.map((l) => <a key={l.label} href={siteHref(page, l.to)}>{l.label}</a>)}
        </span>
      </footer>
      <Toaster />
    </HorizonProvider>
  );
}
