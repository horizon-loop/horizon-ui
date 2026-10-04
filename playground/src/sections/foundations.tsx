import { useState } from "react";
import { Divider, FileIcon, Groove, Icons, Inline, Kbd, Key, ScrollArea, SplitPane, Stack, Tray } from "@horizonloop/ui";
import type { FileKind } from "@horizonloop/ui";
import tokens from "../../../src/tokens/tokens.json";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const colorNames: string[] = tokens.colors.map((c) => c.name);

const COLOR_GROUPS: Array<[string, (n: string) => boolean]> = [
  ["Surfaces", (n) => ["canvas", "panel", "surface", "raised", "overlay", "dialog", "inset", "field", "ink", "on-ink", "scrim", "tooltip"].includes(n)],
  ["Text", (n) => n.startsWith("fg") || n === "tooltip-fg" || n === "selection-text"],
  ["Lines and states", (n) => n.startsWith("line") || ["hover", "hover-2", "pressed", "selected", "selected-inactive", "focus-ring", "caret-row", "live", "well"].includes(n)],
  ["Tactile", (n) => n.startsWith("key") || n.startsWith("tray")],
  ["Accent and status", (n) => /^(accent|success|warning|danger|info)/.test(n)],
  ["Categorical", (n) => n.startsWith("cat-")],
  ["Syntax", (n) => n.startsWith("syn-")],
  ["AI", (n) => n.startsWith("ai-")],
  ["Version control", (n) => n.startsWith("vcs-")],
];

const Swatch = ({ name }: { name: string }) => (
  <div className="min-w-0">
    <div
      className="h-11 rounded-hz-field"
      style={{ background: `var(--color-hz-${name})`, boxShadow: "inset 0 0 0 1px var(--color-hz-line)" }}
    />
    <div className="font-hz-mono text-hz-xs text-hz-fg-subtle mt-1.5 truncate">{name}</div>
  </div>
);

function Colors() {
  const used = new Set<string>();
  const groups = COLOR_GROUPS.map(([title, test]) => {
    const names = colorNames.filter((n) => !used.has(n) && test(n));
    names.forEach((n) => used.add(n));
    return { title, names };
  });
  const rest = colorNames.filter((n) => !used.has(n));
  if (rest.length) groups.push({ title: "Other", names: rest });
  return (
    <>
      {groups.map((g) => (
        <Specimen key={g.title} label={`${g.title} (${g.names.length})`} wide>
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }}>
            {g.names.map((n) => <Swatch key={n} name={n} />)}
          </div>
        </Specimen>
      ))}
      <Specimen label="AI gradient (AI surfaces only)" wide>
        <div className="h-12 rounded-hz-card bg-hz-ai shadow-hz-ai-glow" />
        <div className="font-hz-mono text-hz-xs text-hz-fg-subtle mt-2">ai-1, ai-2, ai-3</div>
      </Specimen>
    </>
  );
}

const TYPE_ROWS = [
  { step: "2xl", px: "26 / 32", cls: "text-hz-2xl font-semibold" },
  { step: "xl", px: "20 / 26", cls: "text-hz-xl font-semibold" },
  { step: "lg", px: "16 / 22", cls: "text-hz-lg font-medium" },
  { step: "md", px: "14 / 20", cls: "text-hz-md" },
  { step: "base", px: "13 / 18", cls: "text-hz-base" },
  { step: "sm", px: "12 / 16", cls: "text-hz-sm" },
  { step: "xs", px: "11 / 14", cls: "text-hz-xs" },
] as const;

function Type() {
  return (
    <>
      <Specimen label="Sans scale (Inter)" wide>
        <Stack gap={3}>
          {TYPE_ROWS.map((r) => (
            <div key={r.step} className="flex items-baseline gap-4">
              <span className="font-hz-mono text-hz-xs text-hz-fg-subtle w-28 shrink-0 whitespace-nowrap">{r.step} · {r.px}</span>
              <span className={`${r.cls} text-hz-fg truncate`}>Refactor the session service to stream tokens</span>
            </div>
          ))}
        </Stack>
      </Specimen>
      <Specimen label="Mono (JetBrains Mono)">
        <Stack gap={2}>
          <code className="font-hz-mono text-hz-base text-hz-fg">val plan = apollo.plan(task)</code>
          <code className="font-hz-mono text-hz-sm text-hz-fg-muted">./build test --only SessionTest</code>
          <code className="font-hz-mono text-hz-xs text-hz-fg-subtle">0123456789 {"{ } [ ] => != ->"}</code>
        </Stack>
      </Specimen>
      <Specimen label="Weights and tones">
        <Stack gap={2}>
          <span className="text-hz-md font-normal text-hz-fg">Regular foreground</span>
          <span className="text-hz-md font-medium text-hz-fg">Medium foreground</span>
          <span className="text-hz-md font-semibold text-hz-fg">Semibold foreground</span>
          <span className="text-hz-md text-hz-fg-muted">Muted foreground</span>
          <span className="text-hz-md text-hz-fg-subtle">Subtle foreground</span>
          <span className="text-hz-md text-hz-fg-disabled">Disabled foreground</span>
        </Stack>
      </Specimen>
      <Specimen label="Caps label and tabular figures">
        <Stack gap={3}>
          <span className="hz-caps text-hz-xs text-hz-fg-subtle">Working tree · 3 changes</span>
          <span className="hz-tabular font-hz-mono text-hz-md text-hz-fg">1,204.50 / 88.10 / 7.00</span>
        </Stack>
      </Specimen>
    </>
  );
}

const ELEVATION = [
  { label: "0 flat", cls: "bg-hz-surface" },
  { label: "1 card", cls: "bg-hz-surface shadow-hz-1" },
  { label: "2 raised", cls: "bg-hz-raised shadow-hz-2" },
  { label: "3 popover", cls: "bg-hz-overlay shadow-hz-3" },
  { label: "4 dialog", cls: "bg-hz-dialog shadow-hz-4" },
] as const;

function Elevation() {
  return (
    <>
      <Specimen label="Levels 0 to 4 on canvas" wide>
        <div className="bg-hz-canvas rounded-hz-card p-12" style={{ display: "grid", gap: 56, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          {ELEVATION.map((e) => (
            <div key={e.label} className={`${e.cls} rounded-hz-card h-28 p-3 flex items-end text-hz-sm text-hz-fg-muted`}>
              {e.label}
            </div>
          ))}
        </div>
      </Specimen>
      <Specimen label="Inset and hairlines">
        <Stack gap={4}>
          <div className="bg-hz-inset shadow-hz-inset rounded-hz-field h-16 p-3 text-hz-sm text-hz-fg-muted">Inset field</div>
          <div className="bg-hz-panel hz-hairline-b h-12 px-3 flex items-center text-hz-sm text-hz-fg-muted">Bottom hairline</div>
          <div className="bg-hz-panel hz-hairline-r h-12 px-3 flex items-center text-hz-sm text-hz-fg-muted">Right hairline</div>
        </Stack>
      </Specimen>
    </>
  );
}

const ANIMATIONS = [
  ["fade-in", "hz-animate-fade-in"],
  ["pop-in", "hz-animate-pop-in"],
  ["slide-up", "hz-animate-slide-up"],
  ["slide-down", "hz-animate-slide-down"],
  ["fade-out", "hz-animate-fade-out"],
  ["pop-out", "hz-animate-pop-out"],
] as const;

/** Exit animations end invisible, so they sit at rest and only play on click, then reset. */
function useReplay(out: boolean) {
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState(!out);
  const replay = () => {
    setN((v) => v + 1);
    setPlaying(true);
    if (out) setTimeout(() => setPlaying(false), 900);
  };
  return { n, playing, replay };
}

function Replay({ name, cls }: { name: string; cls: string }) {
  const out = name.endsWith("-out");
  const { n, playing, replay } = useReplay(out);
  return (
    <div className="flex flex-col items-start gap-3">
      <button onClick={replay} className="hz-key rounded-hz-key h-hz-control-sm px-3 text-hz-sm text-hz-fg">Replay {name}</button>
      <div key={n} className={`${playing ? cls : ""} bg-hz-surface shadow-hz-2 rounded-hz-card h-14 w-32 flex items-center justify-center text-hz-sm text-hz-fg-muted`}>{name}</div>
    </div>
  );
}

function ReplayHeight({ name, cls }: { name: string; cls: string }) {
  const { n, playing, replay } = useReplay(name === "collapse");
  return (
    <div className="flex flex-col items-start gap-3">
      <button onClick={replay} className="hz-key rounded-hz-key h-hz-control-sm px-3 text-hz-sm text-hz-fg">Replay {name}</button>
      <div
        key={n}
        className={`${playing ? cls : ""} bg-hz-surface shadow-hz-2 rounded-hz-card w-32 flex items-center justify-center text-hz-sm text-hz-fg-muted`}
        style={{ "--radix-collapsible-content-height": "56px", height: 56 } as React.CSSProperties}
      >
        {name}
      </div>
    </div>
  );
}

function Motion() {
  return (
    <>
      <Specimen label="Entry animations (click to replay)" wide>
        <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
          {ANIMATIONS.map(([name, cls]) => <Replay key={name} name={name} cls={cls} />)}
          <ReplayHeight name="expand" cls="hz-animate-expand" />
          <ReplayHeight name="collapse" cls="hz-animate-collapse" />
        </div>
      </Specimen>
      <Specimen label="Looping indicators">
        <Inline gap={6}>
          <span className="hz-live-dot hz-animate-pulse-dot" />
          <span className="block size-4 rounded-full border-2 border-hz-line-strong border-t-hz-accent hz-animate-spin" />
          <span className="inline-block h-4 w-0.5 bg-hz-fg hz-animate-caret" />
          <span className="block size-3 rounded-full bg-hz-accent text-hz-accent hz-animate-ring-pulse" />
        </Inline>
      </Specimen>
      <Specimen label="Skeleton and shimmer">
        <Stack gap={3}>
          <div className="h-3 rounded-full hz-animate-skeleton" style={{ width: "75%" }} />
          <div className="h-3 rounded-full hz-animate-skeleton" style={{ width: "50%" }} />
          <div className="h-8 rounded-hz-field hz-animate-shimmer bg-hz-inset" />
        </Stack>
      </Specimen>
      <Specimen label="Busy text">
        <Stack gap={3}>
          <span className="hz-shimmer-text text-hz-md">Reading src/session/Store.kt</span>
          <span className="hz-ai-shimmer text-hz-md">Apollo is planning the change</span>
        </Stack>
      </Specimen>
      <Specimen label="Indeterminate progress">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-hz-inset">
          <div className="h-full rounded-full bg-hz-accent hz-animate-indeterminate" style={{ width: "33%" }} />
        </div>
      </Specimen>
    </>
  );
}

function Layout() {
  return (
    <>
      <Specimen label="Tray, Groove and Kbd (tactile layer)" wide>
        <Stack gap={6} align="start">
          <Tray>
            <Key icon={<Icons.PanelLeft />} label="Toggle sidebar" />
            <Key icon={<Icons.Search />} label="Search" />
            <Groove />
            <Key icon={<Icons.Play />} label="Run" />
            <Key icon={<Icons.Build />} label="Build" pressed />
            <Groove />
            <Kbd keys={["⌘", "K"]} size="md" />
          </Tray>
          <Inline gap={3} wrap>
            <Tray padding="sm" radius="key"><span className="hz-key rounded-hz-key size-hz-key-sm" /><Groove /><span className="hz-key rounded-hz-key size-hz-key-sm" /></Tray>
            <Kbd />
            <Kbd keys={["⇧", "⌘", "P"]} />
            <Kbd keys={["Ctrl", "Alt", "L"]} size="md" />
          </Inline>
          <Groove orientation="horizontal" />
        </Stack>
      </Specimen>
      <Specimen label="Stack and Inline">
        <Stack gap={3}>
          <Inline gap={2}><span className="bg-hz-inset rounded-hz-chip px-2 py-1 text-hz-sm text-hz-fg">main</span><span className="bg-hz-inset rounded-hz-chip px-2 py-1 text-hz-sm text-hz-fg">+12 −4</span></Inline>
          <Inline gap={2} justify="between"><span className="text-hz-sm text-hz-fg-muted">Branch</span><span className="font-hz-mono text-hz-sm text-hz-fg">feature/streaming</span></Inline>
          <Stack gap={1}><span className="text-hz-sm text-hz-fg">Build</span><span className="text-hz-xs text-hz-fg-subtle">Succeeded in 14s</span></Stack>
        </Stack>
      </Specimen>
      <Specimen label="Divider">
        <Stack gap={4}>
          <Divider />
          <Divider variant="dashed" />
          <Divider label="Today" />
          <Inline gap={3} className="h-6"><span className="text-hz-sm text-hz-fg-muted">Files</span><Divider orientation="vertical" /><span className="text-hz-sm text-hz-fg-muted">Symbols</span></Inline>
        </Stack>
      </Specimen>
      <Specimen label="ScrollArea">
        <ScrollArea className="h-32 rounded-hz-field bg-hz-inset" maxHeight={128}>
          <div className="p-3">
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} className="font-hz-mono text-hz-sm text-hz-fg-muted py-0.5">src/feature/module{i + 1}/Handler.kt</div>
            ))}
          </div>
        </ScrollArea>
      </Specimen>
      <Specimen label="SplitPane">
        <div className="h-32 overflow-hidden rounded-hz-field bg-hz-panel" style={{ boxShadow: "inset 0 0 0 1px var(--color-hz-line)" }}>
          <SplitPane
            defaultSize={130}
            min={80}
            max={240}
            first={<div className="p-3 text-hz-sm text-hz-fg-muted">Explorer</div>}
            second={<div className="p-3 text-hz-sm text-hz-fg">Editor</div>}
          />
        </div>
      </Specimen>
    </>
  );
}

const FILE_KINDS: FileKind[] = [
  "folder", "folder-open", "module", "source-folder", "test-folder", "resources",
  "ts", "tsx", "js", "jsx", "json", "css", "html", "md", "kotlin", "java", "go", "rust", "python",
  "swift", "yaml", "toml", "xml", "sql", "shell", "docker", "git", "lock", "image", "env", "config", "file",
];

const Cell = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-2 min-w-0 py-2">
    <div className="text-hz-fg-muted h-6 flex items-center">{children}</div>
    <div className="font-hz-mono text-hz-xs text-hz-fg-subtle truncate max-w-full">{name}</div>
  </div>
);

function IconsSection() {
  const entries = Object.entries(Icons as Record<string, React.ComponentType<{ size?: number }>>).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <Specimen label={`Icons (${entries.length})`} wide>
        <div style={{ display: "grid", gap: 4, gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))" }}>
          {entries.map(([name, I]) => <Cell key={name} name={name}><I size={18} /></Cell>)}
        </div>
      </Specimen>
      <Specimen label={`File icons (${FILE_KINDS.length} kinds)`} wide>
        <div style={{ display: "grid", gap: 4, gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))" }}>
          {FILE_KINDS.map((k) => <Cell key={k} name={k}><FileIcon kind={k} size={18} /></Cell>)}
        </div>
      </Specimen>
    </>
  );
}

export const foundationsSections: SectionDef[] = [
  { id: "foundations-colors", group: "Foundations", title: "Colours", render: () => <Colors /> },
  { id: "foundations-type", group: "Foundations", title: "Type", render: () => <Type /> },
  { id: "foundations-elevation", group: "Foundations", title: "Elevation", render: () => <Elevation /> },
  { id: "foundations-motion", group: "Foundations", title: "Motion", render: () => <Motion /> },
  { id: "foundations-layout", group: "Foundations", title: "Layout and tactile", render: () => <Layout /> },
  { id: "foundations-icons", group: "Foundations", title: "Icons", render: () => <IconsSection /> },
];
