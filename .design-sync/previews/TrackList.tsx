import { HorizonProvider, Icons, TrackList } from "@horizonloop/ui";

const pad = { padding: 16, maxWidth: 360 } as const;

const PROJECTS = [
  { id: "kotlin-service", label: "kotlin-service", description: "~/work/kotlin-service" },
  { id: "web-console", label: "web-console", description: "~/work/web-console" },
  { id: "billing-api", label: "billing-api", description: "~/work/billing-api" },
  { id: "data-pipeline", label: "data-pipeline", description: "~/work/data/pipeline" },
  { id: "design-system", label: "design-system", description: "~/dev/design-system" },
];

export const Projects = () => (
  <div style={pad}><TrackList aria-label="Projects" items={PROJECTS} defaultValue="kotlin-service" /></div>
);

export const Dense = () => (
  <div style={pad}>
    <TrackList
      dense
      aria-label="File menu"
      defaultValue="recent"
      items={[
        { id: "open", label: "Open project", trailing: "⌘O" },
        { id: "recent", label: "Recent", description: "6 items" },
        { id: "clone", label: "Clone repository", trailing: "⌘⇧C" },
        { id: "disabled", label: "Close project", disabled: true },
      ]}
    />
  </div>
);

export const WithIcons = () => (
  <div style={pad}>
    <TrackList
      aria-label="Agents"
      defaultValue="balanced"
      items={[
        { id: "fast", label: "Apollo Fast", icon: <Icons.Bot />, description: "Quick edits and lookups" },
        { id: "balanced", label: "Apollo Balanced", icon: <Icons.Bot />, description: "Default for most tasks" },
        { id: "deep", label: "Apollo Deep", icon: <Icons.Sparkles />, description: "Multi-file refactors" },
      ]}
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, maxWidth: "none", background: "var(--color-hz-canvas)" }}>
      <TrackList aria-label="Projects" items={PROJECTS} defaultValue="billing-api" />
    </div>
  </HorizonProvider>
);
