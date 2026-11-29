import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Card, DataGrid, IconButton, Icons, InsightCarousel, Key, ModelPicker, PermissionPrompt, SegmentedControl, SettingsLayout, StatusPill,
  SYNTAX_CLASS, Toolbar, ToolbarSeparator, ToolRun, ToolRunGroup, WorkflowGraph, highlight, toast,
} from "@horizonloop/ui";
import type { FlowEdge, FlowNode, Language, ToolRunData } from "@horizonloop/ui";
import { AdeScreen } from "../../../playground/src/screens/AdeScreen";
import { DEMO_INSIGHTS, RUNS, RUN_COLUMNS } from "../../../playground/src/demo";
import { CATALOG, COMPONENT_COUNT, groupAnchor } from "../shared/catalog";
import { SiteChrome, VERSION, siteHref } from "../shared/Chrome";
import { Starfield } from "./Starfield";

const INSTALL = "npm i @horizonloop/ui";
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const FAMILIES = NUMBER_WORDS[CATALOG.length] ?? String(CATALOG.length);

function copyInstall() {
  navigator.clipboard?.writeText(INSTALL).then(
    () => toast.success("Copied to the clipboard", { description: INSTALL, duration: 2500 }),
    () => {},
  );
}

/** The install command in a sunken well with a ghost copy key. */
function InstallCommand() {
  return (
    <div className="cmd hz-well">
      <span><b>$</b> {INSTALL}</span>
      <IconButton variant="ghost" label="Copy the install command" icon={<Icons.Copy />} onClick={copyInstall} />
    </div>
  );
}

/** A ModelPicker pinned open below its trigger, its list portalled into this wrapper rather than <body>. The wrapper's CSS
 * makes it a containing block (a filter or transform), so the fixed-position list stays inside it and scrolls with the page;
 * `avoidCollisions={false}` keeps the list below even where the viewport would flip it (at the fold on load). */
function OpenPicker({ className }: { className: string }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return <div ref={setHost} className={className}>{host && <ModelPicker defaultOpen container={host} avoidCollisions={false} />}</div>;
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
            <div className="idewin"><AdeScreen container={sheetHost} /></div>
            {/* The window's Review changes sheet opens here: over the window, clipped and faded with it. */}
            <div ref={setSheetHost} className="idelayer" />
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
        <b className="bg-hz-ai">NEW</b>v{VERSION}: keys, trays, wells, grooves<Icons.ArrowRight aria-hidden="true" />
      </a>
      <h1 className="display h1">Tactile UI for IDEs,<br /><span className="dim">agent consoles and dense tools.</span></h1>
      <p className="lede">
        {COMPONENT_COUNT} React components on one token set, light and dark, two densities. The same tokens drive GPUI, Compose and SwiftUI.
      </p>
      <div className="ctas">
        <InstallCommand />
        <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href={siteHref("home", "docs")}>Read the docs<Icons.ArrowRight aria-hidden="true" /></a>
        <a className="pill pill-key hz-key hz-focus-ring" href={siteHref("home", "components")}>Browse components</a>
      </div>
      <HeroStage />
    </header>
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

function Cell({ area, title, children, blurb, center }: { area: string; title: string; blurb: string; center?: boolean; children: ReactNode }) {
  return (
    <div className={center ? "cell centered" : "cell"} style={{ gridArea: area }}>
      <h3>{title}</h3>
      <p>{blurb}</p>
      {children}
    </div>
  );
}

function Bento() {
  return (
    <section className="sect wrap" id="showcase">
      <div className="head2">
        <div><p className="eyebrow">Components</p><h2 className="display h2">Every part, <span className="dim">at full size.</span></h2></div>
        <p className="sub">No mockups here: each card is a live HorizonUI component at 1:1, cropped by the card, in the theme you are reading.</p>
      </div>
      <div className="bento">
        <Cell area="a" title="Dashboards that stay calm" blurb="Insight cards, Sparkline and a sortable DataGrid.">
          <div className="crop" style={{ left: 24, top: 96, width: 1140 }}>
            <InsightCarousel insights={INSIGHTS} />
            <Card title="Runs" description="Last 24 hours" padding="sm">
              <DataGrid aria-label="Test runs" columns={RUN_COLUMNS} rows={RUNS} density="compact" defaultSort={{ key: "ms", dir: "desc" }} />
            </Card>
          </div>
        </Cell>
        <Cell area="c" title="Settings, as a form" blurb="SettingsLayout, Select, Slider, NumberField, Switch.">
          {/* The demo layout (its Apollo › Models form); the 240px tree runs off the left edge, so the pane starts 8px in. */}
          <div className="crop" style={{ left: -232, top: 96, width: 820, height: 660 }}>
            <SettingsLayout modified className="h-full" />
          </div>
        </Cell>
        <Cell area="b" title="Pick the model" blurb="ModelPicker shows speed and depth at a glance.">
          <OpenPicker className="crop pickhost" />
        </Cell>
        <Cell area="d" title="Tool runs with real diffs" blurb="ToolRun opens to its result.">
          <div className="crop" style={{ left: 24, top: 80, width: 600 }}><ToolRun call={EDIT} defaultOpen /></div>
        </Cell>
        <Cell area="f" title="Keys you can feel" blurb="Ghost keys; the toggled one rises. Try it." center>
          <KeysDemo />
        </Cell>
        <Cell area="e" title="Agents you can watch" blurb="WorkflowGraph with live node state.">
          <div className="crop" style={{ left: -24, top: 84, width: 900 }}><WorkflowGraph direction="horizontal" nodes={FLOW_NODES} edges={FLOW_EDGES} /></div>
        </Cell>
        <Cell area="g" title="Every call, grouped" blurb="ToolRunGroup and StatusPill.">
          <div className="crop" style={{ right: 16, top: 88 }}><StatusPill status="ai" label="Apollo" detail="acting" /></div>
          <div className="crop" style={{ left: 24, top: 136, width: 600 }}><ToolRunGroup calls={CALLS} /></div>
        </Cell>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- runtimes */

/* Swift has no tokenizer of its own; its call-and-closure syntax reads correctly through the Kotlin one. */
const RUNTIMES: { id: string; label: string; file: string; language: Language; code: string }[] = [
  {
    id: "react", label: "React", file: "Tools.tsx", language: "tsx",
    code: `import { Icons, Key, Toolbar, ToolbarSeparator } from "@horizonloop/ui";

<Toolbar aria-label="Canvas tools">
  <Key icon={<Icons.Pointer />} label="Select" />
  <Key icon={<Icons.StickyNote />} label="Note" defaultPressed live />
  <ToolbarSeparator />
  <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" />
</Toolbar>`,
  },
  {
    id: "gpui", label: "GPUI · Rust", file: "tools.rs", language: "rust",
    code: `use horizon::prelude::*;

Toolbar::new("canvas")
    .aria_label("Canvas tools")
    .child(Key::new("select", IconName::Pointer).label("Select"))
    .child(Key::new("note", IconName::StickyNote).default_pressed(true))
    .child(ToolbarSeparator::new())
    .child(Key::new("ask", IconName::Sparkles).tone(KeyTone::Ai))`,
  },
  {
    id: "compose", label: "Compose", file: "Tools.kt", language: "kotlin",
    code: `// Mobile has no Toolbar: round HzIconButtons, the on one raised.
Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
    HzIconButton(HzIcons.Search, "Search", { tool = 0 }, on = tool == 0)
    HzIconButton(HzIcons.Terminal, "Terminal", { tool = 1 }, on = tool == 1)
    HzIconButton(HzIcons.Sparkle, "Ask Apollo", { tool = 2 }, on = tool == 2)
}`,
  },
  {
    id: "swift", label: "SwiftUI", file: "Tools.swift", language: "kotlin",
    code: `// Mobile has no Toolbar: HzIconButton(isOn:) in an HStack.
HStack(spacing: 4) {
    HzIconButton(.search, label: "Search", isOn: tool == 0) { tool = 0 }
    HzIconButton(.terminal, label: "Terminal", isOn: tool == 1) { tool = 1 }
    HzIconButton(.spark, label: "Ask Apollo", isOn: tool == 2) { tool = 2 }
}`,
  },
];

function Runtimes() {
  const [id, setId] = useState(RUNTIMES[0].id);
  const rt = RUNTIMES.find((r) => r.id === id) ?? RUNTIMES[0];
  return (
    <section className="sect wrap runtimes" id="runtimes">
      <div>
        <p className="eyebrow">Runtimes</p>
        <h2 className="display h2">One look, <span className="dim">four runtimes.</span></h2>
        <p className="sub">The tokens compile to Tailwind for React, to native Rust on GPUI (the engine under Zed), and to Compose and SwiftUI for Horizon Mobile.</p>
        <ul className="rtchips">
          <li>React 19 + Tailwind 4</li><li>Rust on GPUI</li><li>Jetpack Compose</li><li>SwiftUI</li>
        </ul>
      </div>
      <div className="codecard">
        <div className="codehead hz-hairline-b">
          <SegmentedControl aria-label="Runtime" value={id} onValueChange={setId} options={RUNTIMES.map((r) => ({ value: r.id, label: r.label }))} />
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
        <h2 className="display">Start in <span className="dim">one line.</span></h2>
        <div className="ctas">
          <InstallCommand />
          <a className="pill bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-focus-ring" href={siteHref("home", "docs")}>Get started</a>
        </div>
      </div>
    </section>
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
          <Catalog />
          <Install />
        </main>
      )}
    </SiteChrome>
  );
}
