import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  Card, DataGrid, IconButton, Icons, InsightCarousel, Key, ModelPicker, PermissionPrompt, SegmentedControl, SettingsLayout, StatusPill,
  SYNTAX_CLASS, Toolbar, ToolbarSeparator, ToolRun, ToolRunGroup, WorkflowGraph, highlight, toast,
} from "@horizonloop/ui";
import type { FlowEdge, FlowNode, Theme, ToolRunData } from "@horizonloop/ui";
import { AdeScreen } from "../../../playground/src/screens/AdeScreen";
import { SettingsDialog } from "../../../playground/src/screens/SettingsScreen";
import { DEMO_INSIGHTS, RUNS, RUN_COLUMNS } from "../../../playground/src/demo";
import { CATALOG, COMPONENT_COUNT, groupAnchor } from "../shared/catalog";
import { RELEASE_LINE, SiteChrome, VERSION, siteHref } from "../shared/Chrome";
import { INSTALL_GUIDES, NATIVE_VERSION, SNIPPETS } from "../shared/snippets";
import type { InstallGuide } from "../shared/snippets";
import { Starfield } from "./Starfield";

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const FAMILIES = NUMBER_WORDS[CATALOG.length] ?? String(CATALOG.length);

function copyText(text: string) {
  navigator.clipboard?.writeText(text).then(
    () => toast.success("Copied to the clipboard", { description: text, duration: 2500 }),
    () => {},
  );
}

/** A ModelPicker held open below its trigger, its list portalled into this wrapper rather than <body>. The wrapper's CSS
 * makes it a containing block (a filter or transform), so the fixed-position list stays inside it and scrolls with the page;
 * `avoidCollisions={false}` keeps the list below even where the viewport would flip it (at the fold on load). It is a
 * showcase, so it stays open: clicks outside, on the trigger or on an option (which still picks it) never close it. */
function OpenPicker({ className }: { className: string }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return <div ref={setHost} className={className}>{host && <ModelPicker open onOpenChange={() => {}} container={host} avoidCollisions={false} />}</div>;
}

/* ---------------------------------------------------------------- hero */

/** The mockup's hero stage: a 1440 × 760 canvas holding the live IDE and three floating parts. From 1024px up it renders
 * at 1:1, centred, so the IDE is wider than the column and runs off narrower screens; `--edge` pulls the side floats back
 * into view there. Below 1024px the whole canvas scales down to the viewport width. A transform rather than CSS zoom, so
 * the popover positioning inside it stays exact. */
function HeroStage() {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, edge: 0 });
  const [sheetHost, setSheetHost] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const w = el.clientWidth;
      setFit(w >= 1024 ? { scale: 1, edge: Math.max(0, (1440 - w) / 2) } : { scale: w / 1440, edge: 0 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const canvas = { transform: `scale(${fit.scale})`, left: fit.scale < 1 ? 0 : undefined, ["--edge" as string]: `${fit.edge}px` };
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <div ref={box} className="stage" style={{ height: 760 * fit.scale }}>
      {/* The planet's edge: haze, a sunrise behind it, and the disc with its lit limb on top. Stars and motes are in the page's atmosphere. */}
      <div className="horizon" aria-hidden="true">
        <div className="haze" />
        <div className="sunrise" />
        <div className="planet" />
      </div>
      <div className="stagecanvas" style={canvas}>
        {/* The shadow sits on a wrapper: a filter on .ide itself would be cut away by its fade mask. */}
        <div className="ideshadow">
          <div className="ide">
            <div className="idewin"><AdeScreen container={sheetHost} onSettings={() => setSettingsOpen(true)} /></div>
            {/* The window's Review changes sheet and Settings dialog open here: over the window, clipped and faded with it. */}
            <div ref={setSheetHost} className="idelayer" />
            {/* The window is short and fades out at the bottom, so the settings layout is shorter than the screen's own. */}
            <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} container={sheetHost} height={520} />
          </div>
        </div>
        <OpenPicker className="lift f-picker" />
        <div className="lift f-perm"><PermissionPrompt /></div>
        <div className="lift f-tools"><Toolbar /></div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <header className="hero">
      <a className="release" href={siteHref("home", "release")}>
        <b className="bg-hz-ai">NEW</b>{RELEASE_LINE}: generative UI with A2UI<Icons.ArrowRight aria-hidden="true" />
      </a>
      <h1 className="display h1">Tactile UI for AI Agents,<br /><span className="dim">IDEs and dense tools.</span></h1>
      <p className="lede">
        {COMPONENT_COUNT} components on one token set, light and dark, two densities: React for the web, and the same look native on desktop, Android and iOS.
      </p>
      <HeroInstall />
      <HeroStage />
    </header>
  );
}

/** Which install guide is showing: the platform tab, and on platforms with two ways (iOS: SwiftUI or Compose
 * Multiplatform) whether the second one is picked. `view` holds the picked way's stack, quick line and steps. */
interface InstallGuideState {
  id: InstallGuide["id"];
  setId: (id: InstallGuide["id"]) => void;
  alt: boolean;
  setAlt: (alt: boolean) => void;
  guide: InstallGuide;
  view: Pick<InstallGuide, "stack" | "quick" | "steps">;
}

function useInstallGuide(): InstallGuideState {
  const [id, setId] = useState<InstallGuide["id"]>("web");
  const [alt, setAlt] = useState(false);
  const guide = INSTALL_GUIDES.find((g) => g.id === id) ?? INSTALL_GUIDES[0];
  const view = alt && guide.alt ? guide.alt : guide;
  return { id, setId, alt, setAlt, guide, view };
}

/** The guide's header row: platform tabs, the SwiftUI / Compose switch where there is one, and the runtime. */
function GuideHead({ state, label }: { state: InstallGuideState; label: string }) {
  const { id, setId, alt, setAlt, guide, view } = state;
  return (
    <div className="guide-head hz-hairline-b">
      <div className="guide-tabs">
        <SegmentedControl aria-label={label} value={id} onValueChange={(v) => setId(v as InstallGuide["id"])}
          options={INSTALL_GUIDES.map((g) => ({ value: g.id, label: g.label }))} />
      </div>
      <span className="guide-meta">
        {guide.alt && (
          <SegmentedControl size="sm" aria-label={`${guide.label} with`} value={alt ? "alt" : "main"} onValueChange={(v) => setAlt(v === "alt")}
            options={[{ value: "main", label: guide.alt.label }, { value: "alt", label: guide.alt.altLabel }]} />
        )}
        <span className="mono">{view.stack}</span>
      </span>
    </div>
  );
}

/** The hero's install card: the Install section's platform tabs (a segmented control on a frosted panel) over the
 * line(s) that add the library, with a copy key. The full steps per platform are in the Install section. */
function HeroInstall() {
  const state = useInstallGuide();
  const { guide, view } = state;
  return (
    <div className="hero-install">
      <GuideHead state={state} label="Install for" />
      <div className="hero-install-body">
        <pre aria-label={`${guide.label} install`}>
          {highlight(view.quick.code, view.quick.language).map((line, j) => (
            <Fragment key={j}>
              {j > 0 && "\n"}
              {view.quick.language === "bash" && <b>$ </b>}
              {line.tokens.map((t, k) => <span key={k} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
            </Fragment>
          ))}
        </pre>
        <IconButton variant="ghost" size="sm" label={`Copy the ${guide.label} install`} icon={<Icons.Copy />} onClick={() => copyText(view.quick.code)} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- bento */

/* Insight cards without body text, as on the agent dashboard: one row of stat, delta and sparkline. */
const INSIGHTS = DEMO_INSIGHTS.slice(0, 3).map((i) => ({ ...i, body: undefined }));

const EDIT: ToolRunData = {
  id: "edit", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 340, resultKind: "diff",
  result: "@@ InvoiceService.kt\n-    val rate = rates[invoice.currency] ?: defaultRate\n+    val rate = rateTable.lookup(invoice.currency)\n+        ?: throw MissingRateException(invoice.currency)",
};
const CALLS: ToolRunData[] = [
  { id: "web", tool: "web", title: "Fetch the rate table notes", status: "running" },
  { id: "read", tool: "read_file", title: "Read RateTable.kt", status: "success", durationMs: 90 },
  { id: "test", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error", durationMs: 5100 },
];

/* The agent dashboard's nightly triage flow: it branches early, so all four nodes fit one card. */
const FLOW_NODES: FlowNode[] = [
  { id: "t", label: "Nightly schedule", kind: "trigger", status: "done", detail: "02:00 UTC" },
  { id: "c", label: "Any failures?", kind: "condition", status: "done", detail: "14 failing tests" },
  { id: "a", label: "Triage agent", kind: "agent", status: "running", detail: "Grouping failures" },
  { id: "o", label: "Post summary", kind: "output", detail: "All green" },
];
const FLOW_EDGES: FlowEdge[] = [{ from: "t", to: "c" }, { from: "c", to: "a", label: "yes" }, { from: "c", to: "o", label: "no" }];

const TOOLS = [
  { id: "select", label: "Select", icon: <Icons.Pointer /> },
  { id: "text", label: "Text", icon: <Icons.Type /> },
  { id: "note", label: "Note", icon: <Icons.StickyNote /> },
  { id: "draw", label: "Draw", icon: <Icons.PenLine /> },
];

function KeysDemo() {
  const [tool, setTool] = useState("note");
  const key = (id: string, label: string, icon: ReactNode, tone?: "ai") => (
    <Key key={id} label={label} icon={icon} tone={tone} pressed={tool === id} live={tool === id} onPressedChange={(on) => on && setTool(id)} />
  );
  return (
    <Toolbar aria-label="Canvas tools">
      {TOOLS.map((t) => key(t.id, t.label, t.icon))}
      <ToolbarSeparator />
      {key("ask", "Ask Apollo", <Icons.Sparkles />, "ai")}
    </Toolbar>
  );
}

interface CellProps { area: string; title: string; blurb: string; center?: boolean; max: string | null; onMax: (area: string | null) => void; children: ReactNode }

/** A bento card. Its key expands it to the full content width with the component uncropped, hiding the other cards,
 * so the component inside can be tried at full size; the same key (or Escape) puts it back. Each card carries its own
 * view-transition name, so the change morphs (see Bento). */
function Cell({ area, title, children, blurb, center, max, onMax }: CellProps) {
  const open = max === area;
  return (
    <div className={["cell", center && "centered", open && "max"].filter(Boolean).join(" ")} style={{ gridArea: open ? undefined : area, viewTransitionName: `bento-${area}` }}>
      <h3>{title}</h3>
      <p>{blurb}</p>
      <IconButton
        className="maxkey" variant="ghost" size="sm" label={open ? `Collapse ${title}` : `Expand ${title}`} aria-pressed={open}
        icon={open ? <Icons.Minimize /> : <Icons.Maximize />} onClick={() => onMax(open ? null : area)}
      />
      {children}
    </div>
  );
}

function Bento() {
  const [max, setMaxState] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const setMax = (area: string | null) => {
    const apply = () => {
      flushSync(() => setMaxState(area));
      // Expanding or collapsing changes the section's height under the reader: bring its top back into view if it left.
      const el = section.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    };
    // The browser snapshots the grid before and after and morphs each card between them; without View Transitions, or
    // under reduced motion, the layout just switches.
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) apply();
    else document.startViewTransition(apply);
  };
  useEffect(() => {
    if (!max) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) setMax(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [max]);
  const cell = { max, onMax: setMax };
  return (
    <section ref={section} className="sect wrap" id="showcase">
      <div className="head2">
        <div><p className="eyebrow">Components</p><h2 className="display h2">Every part, <span className="dim">at full size.</span></h2></div>
        <p className="sub">No mockups here: each card is a live HorizonUI component at 1:1, cropped by the card, in the theme you are reading. Expand one to try it uncropped.</p>
      </div>
      <div className={max ? "bento has-max" : "bento"}>
        <Cell {...cell} area="a" title="Dashboards that stay calm" blurb="Insight cards, Sparkline and a sortable DataGrid.">
          <div className="crop" style={{ left: 24, top: 96, width: 1140 }}>
            <InsightCarousel insights={INSIGHTS} />
            <Card title="Runs" description="Last 24 hours" padding="sm">
              <DataGrid aria-label="Test runs" columns={RUN_COLUMNS} rows={RUNS} density="compact" defaultSort={{ key: "ms", dir: "desc" }} />
            </Card>
          </div>
        </Cell>
        <Cell {...cell} area="c" title="Settings, as a form" blurb="SettingsLayout, Select, Slider, NumberField, Switch.">
          {/* The demo layout (its Apollo › Models form); the 240px tree runs off the left edge, so the pane starts 8px in. */}
          <div className="crop" style={{ left: -232, top: 96, width: 820, height: 660 }}>
            <SettingsLayout modified className="h-full" />
          </div>
        </Cell>
        <Cell {...cell} area="b" title="Pick the model" blurb="ModelPicker shows speed and depth at a glance.">
          <OpenPicker className="crop fit pickhost" />
        </Cell>
        <Cell {...cell} area="d" title="Tool runs with real diffs" blurb="ToolRun opens to its result.">
          <div className="crop" style={{ left: 24, top: 80, width: 600 }}><ToolRun call={EDIT} defaultOpen /></div>
        </Cell>
        <Cell {...cell} area="f" title="Keys you can feel" blurb="Ghost keys; the toggled one rises. Try it." center>
          <KeysDemo />
        </Cell>
        <Cell {...cell} area="e" title="Agents you can watch" blurb="WorkflowGraph with live node state.">
          <div className="crop" style={{ left: -24, top: 84, width: 900 }}><WorkflowGraph direction="horizontal" nodes={FLOW_NODES} edges={FLOW_EDGES} /></div>
        </Cell>
        <Cell {...cell} area="g" title="Every call, grouped" blurb="ToolRunGroup and StatusPill.">
          <div className="crop fit" style={{ right: 16, top: 88 }}><StatusPill status="ai" label="Apollo" detail="acting" /></div>
          <div className="crop" style={{ left: 24, top: 136, width: 600 }}><ToolRunGroup calls={CALLS} /></div>
        </Cell>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- runtimes */

const RUNTIMES = SNIPPETS.Toolbar.runtimes;

/** The four platforms, each with its runtime tab. Compose and SwiftUI ship from horizon-native (Maven Central, SwiftPM);
 * GPUI is still a preview from its repo. */
const PLATFORMS: { id: RuntimeId; name: string; stack: string; targets: string; status: string; icon: ReactNode }[] = [
  { id: "react", name: "Web", stack: "React 19 · Tailwind 4", targets: "Every evergreen browser", status: `v${VERSION} on npm`, icon: <Icons.Globe /> },
  { id: "gpui", name: "Desktop", stack: "Compose Desktop · SwiftUI · Rust GPUI", targets: "macOS, Windows, Linux", status: `v${NATIVE_VERSION}`, icon: <Icons.Monitor /> },
  { id: "compose", name: "Android", stack: "Kotlin · Jetpack Compose", targets: "Android 8.0+ (API 26)", status: `v${NATIVE_VERSION}`, icon: <PhoneGlyph /> },
  { id: "swift", name: "iOS", stack: "Swift · SwiftUI", targets: "iOS 17+", status: `v${NATIVE_VERSION}`, icon: <PhoneGlyph notch /> },
];
type RuntimeId = (typeof RUNTIMES)[number]["id"];

/** A phone outline, for the two mobile platforms (no platform logos). */
function PhoneGlyph({ notch }: { notch?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      {notch ? <path d="M10.5 5h3" /> : <circle cx="12" cy="5.2" r=".6" fill="currentColor" />}
      <path d="M10 18.5h4" />
    </svg>
  );
}

function Runtimes() {
  const [id, setId] = useState<RuntimeId>(RUNTIMES[0].id);
  const rt = RUNTIMES.find((r) => r.id === id) ?? RUNTIMES[0];
  return (
    <section className="sect wrap runtimes" id="runtimes">
      <div>
        <p className="eyebrow">Platforms</p>
        <h2 className="display h2">Web, desktop, Android, iOS. <span className="dim">One look.</span></h2>
        <p className="sub">One token file compiles to Tailwind for React, to Jetpack Compose for Android and desktop, to SwiftUI for iOS and macOS, and to native Rust on GPUI (the engine under Zed). Pick a platform to see the same toolbar in its code.</p>
        <div className="platforms" role="group" aria-label="Platforms">
          {PLATFORMS.map((p) => (
            <button key={p.id} type="button" className="platform hz-focus-ring" aria-pressed={p.id === id} onClick={() => setId(p.id)}>
              <span className="pf-head">{p.icon}<b>{p.name}</b><span className="pf-status">{p.status}</span></span>
              <span className="pf-stack">{p.stack}</span>
              <span className="pf-targets">{p.targets}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="codecard">
        <div className="codehead hz-hairline-b">
          <SegmentedControl aria-label="Runtime" value={id} onValueChange={(v) => setId(v as RuntimeId)} options={RUNTIMES.map((r) => ({ value: r.id, label: r.label }))} />
          <span className="mono">{rt.file}</span>
        </div>
        <pre aria-label={`${rt.label} example`}>
          {highlight(rt.code, rt.language).map((line, i) => (
            <Fragment key={i}>
              {i > 0 && "\n"}
              {line.tokens.map((t, j) => <span key={j} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
            </Fragment>
          ))}
        </pre>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- phones */

/** Horizon Mobile screens as its own screenshot tests render them (android/ and ios/ build/hz-shots, 2x, resized):
 * real Compose and SwiftUI output, not the design references. Each swaps with the site theme. */
const PHONES = [
  { platform: "android", screen: "agents", caption: "Agents", by: "Android · Jetpack Compose" },
  { platform: "ios", screen: "session", caption: "A session with Apollo", by: "iOS · SwiftUI" },
  { platform: "ios", screen: "approve", caption: "Approve a command", by: "iOS · SwiftUI" },
  { platform: "android", screen: "runs", caption: "Runs, swiped to Retry", by: "Android · Jetpack Compose" },
] as const;

function Phones({ theme }: { theme: Theme }) {
  return (
    <section className="sect wrap" id="mobile">
      <div className="head2">
        <div><p className="eyebrow">Horizon Mobile</p><h2 className="display h2">On the phone, <span className="dim">natively.</span></h2></div>
        <p className="sub">Rendered by the Compose and SwiftUI libraries themselves, from their screenshot tests: 44pt targets, one raised tray per screen, sheets for decisions.</p>
      </div>
      <div className="phones">
        {PHONES.map((p) => (
          <figure key={p.screen} className="phone">
            <img src={`mobile/${p.platform}-${p.screen}-${theme}.webp`} width={260} height={563} loading="lazy"
              alt={`Horizon Mobile ${p.caption} screen on ${p.by}, ${theme} theme`} />
            <figcaption><b>{p.caption}</b><span>{p.by}</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** titan's overview parts, cut out as the app renders them with frozen data (site/public/built/titan-<part>-<theme>.webp). */
const TITAN_VITALS = [
  { part: "vital-health", alt: "Health card: all normal, 17 of 17 checks, with a check ring" },
  { part: "vital-model", alt: "Model card: qwen3.8-27b serving on GPUStack" },
  { part: "vital-power", alt: "GPU power card: 480 of 700 W with a sparkline" },
  { part: "vital-uptime", alt: "Uptime card: 7 h 15 min with CPU and RAM use" },
];

function TitanPart({ part, theme, w, h, alt }: { part: string; theme: Theme; w: number; h: number; alt: string }) {
  return <figure className="tp"><img src={`built/titan-${part}-${theme}.webp`} width={w} height={h} loading="lazy" alt={alt} /></figure>;
}

/** A real app built on HorizonUI: titan, a home GPU server's console, shown as its parts in the reader's theme. */
function BuiltWith({ theme }: { theme: Theme }) {
  return (
    <section className="sect wrap" id="built">
      <div className="head2">
        <div><p className="eyebrow">Built with HorizonUI</p><h2 className="display h2">titan, <span className="dim">a home AI server's console.</span></h2></div>
        <p className="sub">Two RTX 3090s serving a local model, watched live every two seconds. Each piece is a part of titan's overview, cut out as it renders.</p>
      </div>
      <div className="tparts">
        <div className="tvitals">
          {TITAN_VITALS.map((v) => <TitanPart key={v.part} {...v} theme={theme} w={572} h={212} />)}
          <p className="tcap">Stat cards: a number, its context and a sparkline or a status ring.</p>
        </div>
        <div className="tcol">
          <TitanPart part="gpu" theme={theme} w={1168} h={1082} alt="GPU card: load, power and core temperature gauges with sparklines, and a VRAM map cell by cell" />
          <p className="tcap">A GPU card: three gauges, their last five minutes, and VRAM as a map of 256 MB cells, by process.</p>
          <div className="tnote">
            <p className="eyebrow">What titan takes from HorizonUI</p>
            <ul><li>Cards, tabs, badges and status pills</li><li>Gauges, sparklines and cell maps drawn in its tokens</li><li>Light and dark from one theme switch: try the toggle above</li></ul>
          </div>
        </div>
        <div className="tcol">
          <TitanPart part="cpu" theme={theme} w={1304} h={894} alt="CPU panel: load, clock and temperature, a bar per thread on each CCD, and five minutes of history" />
          <p className="tcap">Every CPU thread, grouped by chiplet, hot ones in red.</p>
          <TitanPart part="mem" theme={theme} w={1102} h={894} alt="Memory map: 26.9 of 128 GB in use, one cell per GB, coloured by apps, shared, cache, crash kernel, free and firmware" />
          <p className="tcap">128 GB of memory, one cell per gigabyte.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- catalog, install */

function Catalog() {
  return (
    <section className="sect wrap" id="families">
      <div className="head2">
        <div><p className="eyebrow">Catalog</p><h2 className="display h2">{COMPONENT_COUNT} components, <span className="dim">{FAMILIES} families.</span></h2></div>
        <a className="more" href={siteHref("home", "kitchensink")}>Open the kitchen sink<Icons.ArrowRight aria-hidden="true" /></a>
      </div>
      <div className="catalog">
        {CATALOG.map((g) => (
          <a key={g.group} className="cat" href={siteHref("home", "kitchensink", `#${groupAnchor(g.group)}`)}>
            <span className="top"><b>{g.group}</b><span className="mono">{g.components.length}</span></span>
            <p>{g.blurb}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function Install() {
  return (
    <section className="wrap" id="install">
      <div className="install">
        {/* A second, smaller planet rising under the guide; the page ends where the hero began. */}
        <div className="install-sky" aria-hidden="true"><div className="install-sun" /><div className="install-planet" /></div>
        <p className="eyebrow">Install</p>
        <h2 className="display h2">Start in <span className="dim">one line.</span></h2>
        <p className="sub">Pick a platform: add the package, set up the theme, use the components. Every component renders a working demo with no props.</p>
        <div className="ctas">
          <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href={siteHref("home", "docs")}>Get started<Icons.ArrowRight aria-hidden="true" /></a>
          <a className="pill pill-key hz-key hz-focus-ring" href={siteHref("home", "github")}>GitHub</a>
        </div>
        <InstallGuides />
      </div>
    </section>
  );
}

/** The install steps for each platform under one row of tabs: React on the web, Compose on Android and desktop,
 * SwiftUI on iOS and macOS (iOS also with Compose Multiplatform), Rust on GPUI. Each step names its file and copies
 * its code. */
function InstallGuides() {
  const state = useInstallGuide();
  const { guide, view, alt } = state;
  return (
    <div className="guide">
      <GuideHead state={state} label="Platform" />
      <ol className="guide-steps" aria-label={`${guide.label} install steps`}>
        {view.steps.map((s, i) => (
          <li key={`${guide.id}-${alt}-${i}`}>
            <div className="guide-step">
              <span className="n">{String(i + 1).padStart(2, "0")}</span>
              <b>{s.title}</b>
              <span className="mono">{s.file}</span>
            </div>
            <div className="guide-code hz-well">
              <pre aria-label={`${s.file}`}>
                {highlight(s.code, s.language).map((line, j) => (
                  <Fragment key={j}>
                    {j > 0 && "\n"}
                    {line.tokens.map((t, k) => <span key={k} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
                  </Fragment>
                ))}
              </pre>
              <IconButton variant="ghost" size="sm" label={`Copy ${s.file}`} icon={<Icons.Copy />} onClick={() => copyText(s.code)} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------------------------------------------------------- page */

/** The grain over the aurora: fractal noise as an inline SVG, tiled. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`;

export function Home() {
  return (
    <SiteChrome page="home">
      {(theme) => (
        <main className="home">
          <div className="atmo" aria-hidden="true">
            <div className="sky" />
            <Starfield theme={theme} horizon=".planet" />
            <div className="grain" style={{ backgroundImage: GRAIN }} />
          </div>
          <Hero />
          <Bento />
          <Runtimes />
          <Phones theme={theme} />
          <BuiltWith theme={theme} />
          <Catalog />
          <Install />
        </main>
      )}
    </SiteChrome>
  );
}
