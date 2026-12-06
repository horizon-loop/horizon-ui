import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  Button, Card, DataGrid, HorizonProvider, IconButton, Icons, InsightCarousel, Key, ModelPicker, SegmentedControl, SettingsLayout,
  StatusPill, Switch, SYNTAX_CLASS, TextField, Toolbar, ToolbarSeparator, ToolRun, ToolRunGroup, WorkflowGraph, highlight, toast,
} from "@horizonloop/ui";
import type { FlowEdge, FlowNode, Scale, Theme, ToolRunData } from "@horizonloop/ui";
import { AdeScreen } from "../../../playground/src/screens/AdeScreen";
import { SettingsDialog } from "../../../playground/src/screens/SettingsScreen";
import { DEMO_INSIGHTS, RUNS, RUN_COLUMNS } from "../../../playground/src/demo";
import { CATALOG, COMPONENT_COUNT, groupAnchor } from "../shared/catalog";
import { RELEASE_LINE, SiteChrome, VERSION, siteHref } from "../shared/Chrome";
import { INSTALL_GUIDES, NATIVE_VERSION, PROMPT_GUIDE, SNIPPETS } from "../shared/snippets";

/** The install tabs: the platforms, then a prompt for a coding agent to do it. */
const INSTALL_TABS = [...INSTALL_GUIDES, PROMPT_GUIDE];
import { GuideHead, PlatformIcons, usePlatformGuide } from "../shared/PlatformGuide";
import { Atmosphere, Horizon } from "../shared/Atmosphere";
import { useHeroAgent } from "./HeroAgent";
import { TitanCpu, TitanGpu, TitanMemory } from "../titan/Titan";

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
 * into view there. Below 1024px the whole canvas scales down to the viewport width. On phones the whole window would be
 * unreadable, so the stage shows only Apollo's panel (canvas x 905–1381), where the generated UI streams in, and drops
 * the floats. A transform rather than CSS zoom, so the popover positioning inside it stays exact. */
const AGENT_PANEL = { x: 905, width: 476 };
function HeroStage() {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, edge: 0, x: 0, phone: false });
  const [sheetHost, setSheetHost] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const w = el.clientWidth;
      if (w >= 1024) setFit({ scale: 1, edge: Math.max(0, (1440 - w) / 2), x: 0, phone: false });
      else if (w >= 640) setFit({ scale: w / 1440, edge: 0, x: 0, phone: false });
      else { const scale = w / AGENT_PANEL.width; setFit({ scale, edge: 0, x: -AGENT_PANEL.x * scale, phone: true }); }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const canvas = { transform: `translateX(${fit.x}px) scale(${fit.scale})`, left: fit.scale < 1 ? 0 : undefined, ["--edge" as string]: `${fit.edge}px` };
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  useEffect(() => setHost(box.current), []);
  const live = useHeroAgent(host);
  return (
    <div ref={box} className="stage" data-phone={fit.phone || undefined} style={{ height: 760 * fit.scale }}>
      {/* The planet's edge: haze, a sunrise behind it, and the disc with its lit limb on top. Stars and motes are in the page's atmosphere. */}
      <Horizon />
      <div className="stagecanvas" style={canvas}>
        {/* The shadow sits on a wrapper: a filter on .ide itself would be cut away by its fade mask. */}
        <div className="ideshadow">
          <div className="ide">
            <div className="idewin"><AdeScreen container={sheetHost} onSettings={() => setSettingsOpen(true)} live={live} /></div>
            {/* The window's Review changes sheet and Settings dialog open here: over the window, clipped and faded with it. */}
            <div ref={setSheetHost} className="idelayer" />
            {/* The window is short and fades out at the bottom, so the settings layout is shorter than the screen's own. */}
            <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} container={sheetHost} height={520} />
          </div>
        </div>
        <OpenPicker className="lift f-picker" />
        <div className="lift f-tools"><Toolbar /></div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <header className="hero">
      <a className="release" href={siteHref("home", "release")}>
        <b className="bg-hz-ai">NEW</b>{RELEASE_LINE}: generative UI on every platform<Icons.ArrowRight aria-hidden="true" />
      </a>
      <h1 className="display hero-name">HorizonUI</h1>
      <p className="display hero-sub">Agentic by default. <span className="dim">Tactile by design.</span></p>
      <p className="lede">
        An agentic-first UI that makes working with your agent feel calm, natural... Tactile! On every platform.
      </p>
      <HeroInstall />
      <HeroStage />
    </header>
  );
}

/** The hero's install card: the Install section's tabs (a segmented control on a frosted panel) over one section per
 * framework on that platform: its name, stack and A2UI renderer, and the line(s) that add the library with a copy key.
 * The full steps are in the Install section. */
function HeroInstall() {
  const state = usePlatformGuide(INSTALL_TABS);
  const guide = state.tab;
  // The A2UI line names the frameworks that draw agents' A2UI surfaces.
  const list = (labels: string[]) => labels.length < 2 ? labels.join("") : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
  const renders = guide.variants.filter((v) => v.a2ui).map((v) => v.label);
  const only = guide.variants.length === 1 ? guide.variants[0] : undefined;
  return (
    <div className="hero-install">
      <GuideHead tabs={INSTALL_TABS} state={state} label="Install for" />
      <div className="hero-variants">
        {guide.variants.map((v) => (
          <section key={v.id} className="hv" aria-label={`${v.label}, ${v.stack}`}>
            <div className="hv-name">
              <b><PlatformIcons platforms={v.platforms} />{v.label}{v.a2ui && <span className="hv-a2ui" title={`A2UI renderer: ${v.a2ui}`}><Icons.Sparkles aria-hidden="true" />A2UI</span>}</b>
              <span className="mono">{v.stack}</span>
            </div>
            <pre aria-label={`${v.label} install`} data-wrap={v.wrap || undefined}>
              {/* Shell lines read plain: the bash tokenizer colours parts of URLs and versions. */}
              {highlight(v.quick.code, v.quick.language === "bash" ? "plain" : v.quick.language).map((line, j) => (
                <Fragment key={j}>
                  {j > 0 && "\n"}
                  {v.quick.language === "bash" && <b>$ </b>}
                  {line.tokens.map((t, k) => <span key={k} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
                </Fragment>
              ))}
            </pre>
            <IconButton variant="ghost" size="sm" label={`Copy the ${v.label} install`} icon={<Icons.Copy />} onClick={() => copyText(v.quick.code)} />
          </section>
        ))}
      </div>
      {guide.id === "prompt" ? (
        <a className="hero-install-a2ui hz-hairline-t" href={siteHref("home", "install")}>
          <span className="hero-install-a2ui-tag"><Icons.Bot aria-hidden="true" />Guide</span>
          <span>The agent follows <code>install.md</code>: every framework&apos;s steps and versions, and where the docs are</span>
          <Icons.ArrowRight aria-hidden="true" />
        </a>
      ) : (
        <a className="hero-install-a2ui hz-hairline-t" href={siteHref("home", "a2ui")}>
          <span className="hero-install-a2ui-tag"><Icons.Sparkles aria-hidden="true" />A2UI</span>
          {only?.a2ui
            ? <span>Renders agents&apos; A2UI surfaces with <code>{only.a2ui}</code></span>
            : <span>Renders agents&apos; A2UI surfaces in {list(renders)}</span>}
          <Icons.ArrowRight aria-hidden="true" />
        </a>
      )}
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

/** True while the media query matches (a phone-width viewport for the showcase's mobile versions). */
function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof matchMedia !== "undefined" && matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const sync = () => setOn(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, [query]);
  return on;
}

/** Scales its content down to the available width when it is wider (the workflow graph on a phone), so the whole
 * thing shows instead of a cut-off corner. */
function FitWidth({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const scale = Math.min(1, o.clientWidth / i.scrollWidth);
      setFit({ scale, height: i.scrollHeight * scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="fitwidth" style={{ height: fit.height || undefined }}>
      <div ref={inner} style={{ width: "max-content", transform: `scale(${fit.scale})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}

/** The runs table on a phone: the test and its status, the two columns that fit. */
const PHONE_RUN_COLUMNS = RUN_COLUMNS.filter((c) => c.key === "name" || c.key === "status");

function Bento() {
  const [max, setMaxState] = useState<string | null>(null);
  // Phones get their own versions of the wide cards: one insight per page and two table columns, the settings form
  // without its tree, and (expanded) the whole workflow top to bottom, scaled to fit. Code scrolls inside its block.
  const phone = useMedia("(max-width: 600px)");
  const section = useRef<HTMLElement>(null);
  const setMax = (area: string | null) => {
    const apply = () => {
      flushSync(() => setMaxState(area));
      // Expanding or collapsing changes the section's height under the reader: bring its top back into view if it left.
      const el = section.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    };
    // The browser snapshots the grid before and after and morphs each card between them; without View Transitions, or
    // under reduced motion, the layout just switches. During the transition the sections below and the footer get
    // their own snapshots too (`bento-vt`, site.css), so they glide to where the grid's new height puts them.
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { apply(); return; }
    const root = document.documentElement;
    root.classList.add("bento-vt");
    document.startViewTransition(apply).finished.finally(() => root.classList.remove("bento-vt"));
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
            <InsightCarousel insights={INSIGHTS} pageSize={phone ? 1 : 3} />
            <Card title="Runs" description="Last 24 hours" padding="sm">
              <DataGrid aria-label="Test runs" columns={phone ? PHONE_RUN_COLUMNS : RUN_COLUMNS} rows={RUNS} density="compact" defaultSort={{ key: "ms", dir: "desc" }} />
            </Card>
          </div>
        </Cell>
        <Cell {...cell} area="c" title="Settings, as a form" blurb="SettingsLayout, Select, Slider, NumberField, Switch.">
          {/* The demo layout (its Apollo › Models form); the 240px tree runs off the left edge, so the pane starts 8px in. */}
          <div className={phone ? "crop keep" : "crop"} style={{ left: -232, top: 96, width: 820, height: 660 }}>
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
          <div className="crop" style={{ left: -24, top: 84, width: 900 }}>{phone && max === "e"
            ? <FitWidth><WorkflowGraph direction="vertical" nodes={FLOW_NODES} edges={FLOW_EDGES} /></FitWidth>
            : <WorkflowGraph direction="horizontal" nodes={FLOW_NODES} edges={FLOW_EDGES} />}</div>
        </Cell>
        <Cell {...cell} area="g" title="Every call, grouped" blurb="ToolRunGroup and StatusPill.">
          <div className="crop fit" style={{ right: 16, top: 88 }}><StatusPill status="ai" label="Apollo" detail="acting" /></div>
          <div className="crop" style={{ left: 24, top: 136, width: 600 }}><ToolRunGroup calls={CALLS} /></div>
        </Cell>
        <Cell {...cell} area="h" title="Server Stats Dashboard" blurb="titan's console: GPU, memory and CPU, live every second.">
          <div className="crop" style={{ left: 24, top: 96, width: 1140 }}>
            <div className="tlive">
              <TitanGpu />
              <TitanMemory />
              <div className="tlive-wide"><TitanCpu /></div>
            </div>
          </div>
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

/** A real app built on HorizonUI: titan, a home GPU server's console. Its GPU, CPU and memory panels run here live on
 * a simulated machine (../titan), in the reader's theme. */
/* ---------------------------------------------------------------- sizes */

/** The provider's `scale`, after macOS control sizes; the numbers are the comfortable control heights and menu rows. */
const SIZES: { scale: Scale; label: string; spec: string }[] = [
  { scale: "small", label: "Small", spec: "controls 24 · 26 · 30 · rows 28" },
  { scale: "regular", label: "Regular", spec: "controls 26 · 30 · 36 · rows 36" },
  { scale: "large", label: "Large", spec: "controls 30 · 34 · 40 · rows 40" },
];

/** The same setting on every runtime. */
const SCALE_API: [string, string][] = [
  ["React", `<HorizonProvider scale="small">`],
  ["Compose", "HzTheme(scale = HzScale.Small)"],
  ["SwiftUI", ".hzScale(.small)  ·  .hzDesktopScale(.small)"],
  ["GPUI", "ThemeOptions::scale(Scale::Small)"],
  ["zgx", `HzTheme.setup { scale = "small" }`],
  ["A2UI", `<HorizonA2UISurface scale="small">`],
];

/** One cluster of real components at one size: a nested provider sets the scale, the theme comes from the page. The
 * model picker stays open inside its own box (translateZ in site.css makes the box its popover's containing block). */
function SizeColumn({ scale, label, spec }: (typeof SIZES)[number]) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return (
    <div className="sz-col">
      <p className="sz-label"><b>{label}</b><span className="mono">{spec}</span></p>
      <HorizonProvider scale={scale} className="bg-transparent">
        <div className="flex flex-col items-start gap-3">
          <SegmentedControl aria-label={`Mode, ${label}`} defaultValue="build" options={[{ value: "plan", label: "Plan" }, { value: "build", label: "Build" }, { value: "review", label: "Review" }]} />
          <TextField aria-label={`Ask Apollo, ${label}`} placeholder="Ask Apollo…" leading={<Icons.Sparkles />} className="w-full" />
          <Switch defaultChecked>Stream responses</Switch>
          <div className="flex gap-2"><Button variant="secondary">Cancel</Button><Button variant="primary" leading={<Icons.Play />}>Run tests</Button></div>
          <div ref={setHost} className="sz-pick" data-scale={scale}>{host && <ModelPicker open onOpenChange={() => {}} container={host} avoidCollisions={false} />}</div>
        </div>
      </HorizonProvider>
    </div>
  );
}

function Sizes() {
  return (
    <section className="sect wrap" id="sizes">
      <div className="head2">
        <div><p className="eyebrow">Sizes</p><h2 className="display h2">Three densities, <span className="dim">same feel.</span></h2></div>
        <p className="sub">Small, regular and large change the geometry: control heights, paddings, gaps, icons and corner radii. Depth, gradients, shadows and colour stay exactly the same.</p>
      </div>
      <div className="sizes">{SIZES.map((s) => <SizeColumn key={s.scale} {...s} />)}</div>
      <dl className="sz-api">
        {SCALE_API.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="mono">{v}</dd></div>)}
      </dl>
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

/** The install steps under one row of tabs (Web, Mobile, Desktop) and a switch between each tab's frameworks: React;
 * Compose, SwiftUI and Compose Multiplatform on mobile; Compose, SwiftUI, GPUI and zgx on desktop. Each step names its
 * file and copies its code. */
function InstallGuides() {
  const state = usePlatformGuide(INSTALL_TABS);
  const { tab: guide, variant } = state;
  return (
    <div className="guide">
      <GuideHead tabs={INSTALL_TABS} state={state} label="Platform" pick />
      <ol className="guide-steps" aria-label={`${variant.label} (${guide.label}) install steps`}>
        {variant.steps.map((s, i) => (
          <li key={`${guide.id}-${variant.id}-${i}`}>
            <div className="guide-step">
              <span className="n">{String(i + 1).padStart(2, "0")}</span>
              <b>{s.title}</b>
              <span className="mono">{s.file}</span>
            </div>
            <div className="guide-code hz-well">
              <pre aria-label={`${s.file}`} data-wrap={variant.wrap || undefined}>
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

export function Home() {
  return (
    <SiteChrome page="home">
      {(theme) => (
        <main className="home">
          <Atmosphere theme={theme} horizon=".planet" />
          <Hero />
          <Bento />
          <Runtimes />
          <Phones theme={theme} />
          <Sizes />
          <Catalog />
          <Install />
        </main>
      )}
    </SiteChrome>
  );
}
