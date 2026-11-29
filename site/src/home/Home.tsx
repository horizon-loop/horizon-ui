import { useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AgentStatus, Badge, Button, CodeBlock, ContextMeter, HorizonProvider, Icons, Inline, Kbd, Key, PermissionPrompt, PromptComposer,
  SegmentedControl, Stack, StatusPill, StreamedAnswer, Switch, TextField, ThoughtTrace, Toolbar, ToolbarSeparator, ToolRun, ToolRunGroup, TrackList, toast,
} from "@horizonloop/ui";
import type { Density, PermissionDecision, Theme, ToolRunData } from "@horizonloop/ui";
import { AdeScreen } from "../../../playground/src/screens/AdeScreen";
import { AgentDashboard } from "../../../playground/src/screens/AgentDashboard";
import { SettingsScreen } from "../../../playground/src/screens/SettingsScreen";
import { DEMO_COMMANDS, DEMO_MENTIONS, DEMO_THOUGHT_STEPS, MODELS, TRACKS } from "../../../playground/src/demo";
import { CATALOG, COMPONENT_COUNT, groupAnchor } from "../shared/catalog";
import { REPO, SiteChrome } from "../shared/Chrome";
import { GitHubGlyph, Mark } from "../shared/Mark";
import { ScaledFrame } from "../shared/ScaledFrame";
import { useSeen } from "../shared/useSeen";

const ICON_COUNT = Object.keys(Icons).length;

/* Hand-drawn bits, in the spirit of a whiteboard sketch. */
const Ticks = ({ className }: { className: string }) => (
  <svg className={`ticks ${className}`} viewBox="0 0 54 54" aria-hidden="true">
    <path d="M14 10l7 13M27 6v15M40 10l-7 13" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 90 90" aria-hidden="true">
    <path d="M80 8C40 6 18 30 14 74M14 74l-8-14M14 74l14-8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PMS = {
  npm: "npm install @horizonloop/ui",
  pnpm: "pnpm add @horizonloop/ui",
  bun: "bun add @horizonloop/ui",
  yarn: "yarn add @horizonloop/ui",
} as const;

function copy(text: string) {
  const write = navigator.clipboard?.writeText(text);
  if (!write) return;
  write.then(() => toast.success("Copied to the clipboard", { description: text, duration: 2500 }), () => {});
}

/* ---------------------------------------------------------------- hero */

function HeroTray() {
  return (
    <div className="handtray">
      <span className="note">press one<Arrow /></span>
      <Stack gap={3} align="center">
        <Toolbar aria-label="Canvas tools">
          <Key icon={<Icons.Pointer />} label="Select" />
          <Key icon={<Icons.Type />} label="Text" />
          <Key icon={<Icons.StickyNote />} label="Note" defaultPressed live />
          <Key icon={<Icons.Image />} label="Image" />
          <ToolbarSeparator />
          <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" live="ai" />
          <Key icon={<Icons.Play />} label="Run" />
        </Toolbar>
        <StatusPill status="ai" label="Apollo is thinking" detail="3 files" />
      </Stack>
    </div>
  );
}

function Hero() {
  return (
    <header className="hero">
      <div className="wrap">
        <div>
          <div className="lockup">
            <Ticks className="tl" />
            <Ticks className="tr" />
            <div className="row"><Mark size={52} /><span className="word">HorizonUI</span></div>
            <div className="tags"><b>Soft depth</b> · React 19 · Tailwind 4 · Radix · <b>Web, desktop, phone</b></div>
          </div>
          <h1 className="display h1">A design system for tools that <span className="brush">think</span>.</h1>
          <p className="lede">
            Window chrome, dock panels, code surfaces, data grids and a full AI kit, with keys you can feel. Built for IDEs, agent
            consoles and anything dense.
          </p>
          <div className="ctas">
            <a className="cta ink" href="kitchensink/">See all {COMPONENT_COUNT} components <Icons.ArrowRight /></a>
            <Button variant="secondary" size="lg" className="font-hz-mono" trailing={<Icons.Copy />} onClick={() => copy(PMS.npm)}>
              npm i @horizonloop/ui
            </Button>
          </div>
        </div>
        <div className="aside">
          <div className="postit">
            Feels like hardware.<br />Thinks like an agent.
            <svg viewBox="0 0 200 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 8C50 3 110 13 196 5M14 18C70 13 120 20 170 15" fill="none" stroke="#1c1a12" strokeWidth="4" strokeLinecap="round" /></svg>
          </div>
          <HeroTray />
        </div>
      </div>
      <div className="wrap">
        <div className="stats">
          <Ticks className="tl green" />
          <Ticks className="tr green" />
          <div className="stat"><b className="acc">{COMPONENT_COUNT}</b><span>components</span></div>
          <div className="stat"><b className="ok">{ICON_COUNT}</b><span>icons, one namespace</span></div>
          <div className="stat"><b>2 × 2</b><span>themes × densities</span></div>
          <div className="stat"><b className="ai">1</b><span>provider to theme it all</span></div>
        </div>
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- live screens */

/** `stage` is the screen's canvas inside the scaled frame: dialogs portal there, so they stay in the mock. */
const SCREENS = {
  ade: { label: "IDE with an agent", render: () => <AdeScreen /> },
  dashboard: { label: "Agent dashboard", render: () => <AgentDashboard toaster={false} /> },
  settings: { label: "Settings", render: (stage: HTMLElement | null) => stage && <SettingsScreen defaultOpen container={stage} /> },
} as const;
type ScreenId = keyof typeof SCREENS;

function LiveScreens({ siteTheme }: { siteTheme: Theme }) {
  const [screen, setScreen] = useState<ScreenId>("ade");
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [themeOverride, setThemeOverride] = useState<Theme | null>(null);
  const theme = themeOverride ?? siteTheme;
  return (
    <section className="sect" id="live">
      <div className="wrap">
        <div className="head2">
          <div>
            <p className="eyebrow">not a screenshot</p>
            <h2 className="display h2">A whole IDE, built<br />from the parts.</h2>
            <p className="sub">Title bar, dock panels, editor, terminal, problems, a chat with an agent that edits, runs tests and asks before it acts. Every pixel below is a HorizonUI component.</p>
          </div>
          <Inline gap={3} wrap>
            <SegmentedControl
              value={screen}
              onValueChange={(v) => setScreen(v as ScreenId)}
              options={(Object.keys(SCREENS) as ScreenId[]).map((id) => ({ value: id, label: SCREENS[id].label }))}
            />
            <SegmentedControl
              value={theme}
              onValueChange={(v) => setThemeOverride(v as Theme)}
              options={[{ value: "light", label: "Light", icon: <Icons.Sun /> }, { value: "dark", label: "Dark", icon: <Icons.Moon /> }]}
            />
          </Inline>
        </div>
        <div className="window">
          <span className="note">It's live.<br />Click around.<Arrow /></span>
          <HorizonProvider theme={theme} className="frame">
            <ScaledFrame width={1440} height={900}>
              {/* translateZ makes the stage the containing block of the dialog's fixed scrim and panel (zoom does not). */}
              <div ref={setStage} className="relative bg-hz-canvas p-3" style={{ height: 900, transform: "translateZ(0)" }}>{SCREENS[screen].render(stage)}</div>
            </ScaledFrame>
          </HorizonProvider>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- tactile */

function Layer({ letter, color, title, rule, demo, children }: { letter: string; color: string; title: ReactNode; rule: string; demo: ReactNode; children: ReactNode }) {
  return (
    <div className="layer" style={{ ["--c" as string]: color }}>
      <span className="big" aria-hidden="true">{letter}</span>
      <div className="demo">{demo}</div>
      <h3 className="h3">{title}</h3>
      <p>{children}</p>
      <span className="rule">{rule}</span>
    </div>
  );
}

function Tactile() {
  const [wifi, setWifi] = useState(true);
  return (
    <section className="sect" id="tactile">
      <div className="wrap">
        <p className="eyebrow">the tactile layer</p>
        <h2 className="display h2">Four materials.<br />Depth spent once.</h2>
        <p className="sub">Flat UIs make you hunt for what is clickable; all-raised UIs shout. HorizonUI gives each bar one raised tray, at most one raised and one sunken thing inside it, and lets everything else rest flat until you touch it.</p>
        <div className="layers" style={{ marginTop: 36 }}>
          <Layer letter="K" color="var(--color-hz-accent)" title={<><em>K</em>eys</>} rule="hz-key · hz-key-ghost" demo={
            <Toolbar size="sm" aria-label="Draw tools">
              <Key icon={<Icons.Type />} label="Text" />
              <Key icon={<Icons.PenLine />} label="Draw" defaultPressed />
              <Key icon={<Icons.Link />} label="Link" />
            </Toolbar>
          }>
            In a toolbar, keys rest flat and tint under your finger; the selected one rises like a keycap. On their own, keys are keycaps that sink one pixel when pressed.
          </Layer>
          <Layer letter="T" color="var(--color-hz-ai-2)" title={<><em>T</em>rays</>} rule="hz-tray" demo={
            <Toolbar size="sm">
              <Key size="sm" icon={<Icons.Play />} label="Run" />
              <Key size="sm" icon={<Icons.Debug />} label="Debug" />
              <ToolbarSeparator />
              <Key size="sm" icon={<Icons.Stop />} label="Stop" tone="danger" />
            </Toolbar>
          }>
            Toolbars, palettes, menus and the composer sit in trays: a soft gradient, a lit top edge, one soft shadow. The tray is the raised thing; what's inside stays quiet.
          </Layer>
          <Layer letter="W" color="var(--color-hz-success)" title={<><em>W</em>ells</>} rule="hz-well · hz-field" demo={
            <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
              <TextField placeholder="Search files" leading={<Icons.Search />} aria-label="Search files" />
              <Switch checked={wifi} onCheckedChange={setWifi}>Sync {wifi ? "on" : "off"}</Switch>
            </div>
          }>
            Fields, tracks and unchecked choices sink in. Focus lifts a field out with a soft glow.
          </Layer>
          <Layer letter="G" color="var(--color-hz-warning)" title={<><em>G</em>rooves</>} rule="Groove" demo={
            <Toolbar size="sm" aria-label="Edit">
              <Key icon={<Icons.Undo />} label="Undo" />
              <Key icon={<Icons.Redo />} label="Redo" />
              <ToolbarSeparator />
              <Key icon={<Icons.ZoomOut />} label="Zoom out" />
              <Key icon={<Icons.ZoomIn />} label="Zoom in" />
              <ToolbarSeparator />
              <Kbd keys={["⌘", "K"]} />
            </Toolbar>
          }>
            Separators are one soft line: vertical between key groups, horizontal in menus.
          </Layer>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- platforms */

const PLATFORMS = [
  {
    name: "Web",
    runtime: "React 19",
    blurb: `@horizonloop/ui: ${COMPONENT_COUNT} components on Tailwind 4 tokens and Radix behaviour. The reference every port is measured against.`,
    chips: ["React 19", "Tailwind 4", "Radix", "Light + dark"],
  },
  {
    name: "Desktop",
    runtime: "GPUI · Rust",
    blurb: "The same components painted natively by GPUI: no DOM, a 120 Hz frame budget, padding audits and pixel comparisons against the web in the test suite.",
    chips: ["Rust", "GPUI", "120 Hz", "≤ 5% from web"],
  },
  {
    name: "Phone",
    runtime: "Compose · SwiftUI",
    blurb: "Horizon Mobile: 44pt targets, a floating tab bar as the one raised tray, sheets for decisions, Geist type. One token file generates the Kotlin and the Swift.",
    chips: ["Jetpack Compose", "SwiftUI", "Geist", "One token file"],
  },
] as const;

const PHONES = [
  { src: "mobile/agents-dark.webp", alt: "Horizon Mobile Agents screen in dark: a card asking to approve npm publish, running agents with progress, a floating tab bar.", caption: "Agents" },
  { src: "mobile/approve-dark.webp", alt: "Horizon Mobile approval sheet in dark: Run npm publish?, the command in a sunken well, Run once and Deny.", caption: "Approve a command" },
  { src: "mobile/runs-light.webp", alt: "Horizon Mobile Runs screen in light: filter chips, a run row swiped to Retry and Logs, an undo toast above the tab bar.", caption: "Runs" },
] as const;

function Platforms() {
  return (
    <section className="sect" id="platforms">
      <div className="wrap">
        <p className="eyebrow">same material, three runtimes</p>
        <h2 className="display h2">Web, desktop, phone.<br />One token set.</h2>
        <p className="sub">The React library is the source. Its tokens and depth recipes drive a native GPUI port for desktop apps, and Horizon Mobile: the system rebuilt for the thumb in Jetpack Compose and SwiftUI.</p>
        <div className="catalog" style={{ marginTop: 36 }}>
          {PLATFORMS.map((p) => (
            <div key={p.name} className="cat">
              <div className="top">
                <span className="h3">{p.name}</span>
                <Badge variant="soft" tone={p.name === "Phone" ? "ai" : "neutral"}>{p.runtime}</Badge>
              </div>
              <p>{p.blurb}</p>
              <div className="chips">{p.chips.map((c) => <span key={c} className="chip">{c}</span>)}</div>
            </div>
          ))}
        </div>
        <div className="phones">
          <span className="note">Same keys.<br />Thumb-sized.<Arrow /></span>
          {PHONES.map((p) => (
            <figure key={p.src} className="phone">
              <img src={p.src} alt={p.alt} width={390} height={844} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- AI kit */

const ANSWER = `The flaky test comes from **rounding twice**. \`post()\` converts with the raw rate, then \`LedgerEntry\` rounds again.

- Move the lookup into \`RateTable.lookup(currency)\`
- Make a missing rate throw \`MissingRateException\`
- Round once, at the ledger boundary

I can apply the edit and rerun \`InvoiceServiceTest\`.`;

const CALLS: ToolRunData[] = [
  { id: "r", tool: "read_file", title: "Read InvoiceService.kt", status: "success", durationMs: 120 },
  { id: "s", tool: "search", title: "Search for lookup(", status: "success", durationMs: 340, result: "3 call sites" },
  { id: "e", tool: "edit_file", title: "Edit InvoiceService.kt", status: "success", durationMs: 610 },
];
const RUNNING: ToolRunData = { id: "t", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "running", args: { command: "./build test --only InvoiceServiceTest" } };

function AiKit() {
  const section = useRef<HTMLElement>(null);
  const seen = useSeen(section);
  const [run, setRun] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [decision, setDecision] = useState<PermissionDecision | undefined>();
  const replay = () => { setAnswered(false); setRun((n) => n + 1); };
  return (
    <section className="sect" id="ai" ref={section}>
      <div className="wrap">
        <div className="head2">
          <div>
            <p className="eyebrow">built for agents</p>
            <h2 className="display h2">The AI kit is <span className="grad">the point</span>,<br />not an add-on.</h2>
            <p className="sub">Thinking, streaming, tool calls, permissions, diffs and context, all as plain props. Your agent loop drives them; HorizonUI draws them.</p>
          </div>
          <Button variant="ai" leading={<Icons.Refresh />} onClick={replay}>Replay the agent</Button>
        </div>
        <div className="aikit">
          <div className="panel span-7">
            <div className="cap"><span>StreamedAnswer · AgentStatus</span><AgentStatus compact name="Apollo" state={answered ? "done" : "acting"} detail={answered ? "Answer ready" : "Writing"} /></div>
            {seen && (
              <StreamedAnswer
                key={run}
                simulate
                speed={2}
                content={ANSWER}
                onDone={() => setAnswered(true)}
                sources={[{ id: "1", title: "InvoiceService.kt" }, { id: "2", title: "LedgerEntry.kt" }]}
                followUps={["Apply the edit", "Show the diff first"]}
                onFollowUp={(q) => toast.ai(q, { description: "Follow-ups are just callbacks." })}
              />
            )}
          </div>
          <div className="panel span-5">
            <div className="cap"><span>ThoughtTrace</span><Badge tone="ai" variant="soft" size="sm">simulate</Badge></div>
            {seen && <ThoughtTrace key={run} simulate steps={DEMO_THOUGHT_STEPS} />}
          </div>
          <div className="panel span-6">
            <div className="cap"><span>ToolRunGroup · ToolRun</span></div>
            <ToolRunGroup calls={CALLS} defaultOpen />
            <ToolRun call={RUNNING} />
          </div>
          <div className="panel span-6">
            <div className="cap"><span>PermissionPrompt</span>{decision && <Button size="sm" variant="ghost" onClick={() => setDecision(undefined)}>Ask again</Button>}</div>
            <PermissionPrompt
              assistantName="Apollo"
              title="Apollo wants to run the billing tests"
              action={{ tool: "bash", summary: "Run one test class", command: "./build test --only InvoiceServiceTest", risk: "low" }}
              decided={decision}
              onDecision={(d) => { setDecision(d); toast({ title: d === "deny" ? "Denied" : "Allowed", description: `onDecision("${d}")`, tone: d === "deny" ? "danger" : "success" }); }}
            />
          </div>
          <div className="panel span-12">
            <div className="cap"><span>PromptComposer · ContextMeter</span><span className="mono">type / or @</span></div>
            <PromptComposer
              assistantName="Apollo"
              placeholder="Ask Apollo to fix the flaky test…"
              commands={DEMO_COMMANDS}
              mentions={DEMO_MENTIONS}
              models={MODELS}
              model="apollo-balanced"
              contextMeter={<ContextMeter compact used={84_200} limit={200_000} breakdown={[
                { label: "System", tokens: 6_000, tone: "cat-1" }, { label: "Files", tokens: 52_000, tone: "cat-2" },
                { label: "Chat", tokens: 22_000, tone: "cat-3" }, { label: "Tools", tokens: 4_200, tone: "cat-4" },
              ]} />}
              onSubmit={({ text }) => toast.ai("Sent to Apollo", { description: text || "(empty prompt)" })}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- themes and density */

function Specimen({ theme, density }: { theme: Theme; density: Density }) {
  return (
    <HorizonProvider theme={theme} density={density} className="twin">
      <div className="twincap">{theme} · {density}</div>
      <Inline gap={2} wrap>
        <Button>Run tests</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="ai" leading={<Icons.Sparkles />}>Ask Apollo</Button>
      </Inline>
      <TextField placeholder="Filter runs" leading={<Icons.Filter />} aria-label="Filter runs" />
      <TrackList items={TRACKS.slice(0, 4)} defaultValue={TRACKS[1]?.id} aria-label="Runs" />
    </HorizonProvider>
  );
}

function Themes() {
  const [density, setDensity] = useState<Density>("comfortable");
  return (
    <section className="sect" id="themes">
      <div className="wrap">
        <div className="head2">
          <div>
            <p className="eyebrow">one token set</p>
            <h2 className="display h2">Light, dark, roomy, dense.</h2>
            <p className="sub">One <code className="mono">HorizonProvider</code> sets the theme and the density for everything inside it. Providers nest, so a dark panel can live in a light app.</p>
          </div>
          <SegmentedControl
            value={density}
            onValueChange={(v) => setDensity(v as Density)}
            options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]}
          />
        </div>
        <div className="split">
          <Specimen theme="light" density={density} />
          <Specimen theme="dark" density={density} />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- catalog */

function Catalog() {
  return (
    <section className="sect" id="components">
      <div className="wrap">
        <div className="head2">
          <div>
            <p className="eyebrow">everything included</p>
            <h2 className="display h2">{COMPONENT_COUNT} components,<br />nine families.</h2>
          </div>
          <a className="cta ink" href="kitchensink/">Open the kitchen sink <Icons.ArrowRight /></a>
        </div>
        <div className="catalog">
          {CATALOG.map((g) => (
            <div key={g.group} className="cat">
              <div className="top">
                <a className="h3" href={`kitchensink/#${groupAnchor(g.group)}`}>{g.group}</a>
                <Badge variant="soft" tone={g.group === "AI" ? "ai" : "neutral"}>{g.components.length}</Badge>
              </div>
              <p>{g.blurb}</p>
              <div className="chips">
                {g.components.map((c) => <a key={c} className="chip" href={`kitchensink/#${groupAnchor(g.group)}`}>{c}</a>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- install */

const USAGE = `import "@horizonloop/ui/styles.css";
import { HorizonProvider, Button, Icons } from "@horizonloop/ui";

export function App() {
  return (
    <HorizonProvider theme="dark" density="compact">
      <Button variant="ai" leading={<Icons.Sparkles />}>Ask Apollo</Button>
    </HorizonProvider>
  );
}`;

function Install() {
  const [pm, setPm] = useState<keyof typeof PMS>("npm");
  return (
    <section className="sect" id="install">
      <div className="wrap">
        <p className="eyebrow">get it</p>
        <h2 className="display h2">Three steps. Then press keys.</h2>
        <p className="sub">React 19 and React DOM are peer dependencies. Radix, Lucide, clsx and tailwind-merge install with it. No Tailwind setup needed in your app: the stylesheet ships compiled.</p>
        <div className="steps">
          <div className="stepcol">
            <div className="step">
              <div className="n"><i>01</i><b>Install the package</b></div>
              <SegmentedControl size="sm" value={pm} onValueChange={(v) => setPm(v as keyof typeof PMS)} options={(Object.keys(PMS) as (keyof typeof PMS)[]).map((k) => ({ value: k, label: k }))} />
              <CodeBlock code={PMS[pm]} language="bash" showLineNumbers={false} />
            </div>
            <div className="step">
              <div className="n"><i>02</i><b>Import the stylesheet once</b></div>
              <CodeBlock code={`import "@horizonloop/ui/styles.css";`} language="tsx" showLineNumbers={false} />
              <p className="text-hz-sm text-hz-fg-muted" style={{ margin: 0, lineHeight: 1.55 }}>Tokens are utilities with the <code className="mono">hz</code> prefix, so your own markup follows the theme: <code className="mono">bg-hz-surface</code>, <code className="mono">text-hz-fg-muted</code>, <code className="mono">shadow-hz-2</code>.</p>
            </div>
          </div>
          <div className="step">
            <div className="n"><i>03</i><b>Wrap your app and build</b></div>
            <CodeBlock code={USAGE} language="tsx" filename="App.tsx" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function Home() {
  return (
    <SiteChrome page="home">
      {(theme) => (
        <main>
          <Hero />
          <LiveScreens siteTheme={theme} />
          <Tactile />
          <Platforms />
          <AiKit />
          <Themes />
          <Catalog />
          <Install />
          <div className="wrap endcta">
            <a className="ghpill" href={REPO}><GitHubGlyph size={22} />github.com/horizon-loop/horizon-ui<Icons.ArrowRight /></a>
            <span className="note hand">Open source.<br />Go press some keys.</span>
          </div>
        </main>
      )}
    </SiteChrome>
  );
}
