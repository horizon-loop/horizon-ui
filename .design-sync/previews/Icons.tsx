import { HorizonProvider, Icons } from "@horizonloop/ui";

const grid = { display: "grid", gap: 4, gridTemplateColumns: "repeat(6, 96px)", padding: 16 } as const;

const Grid = ({ names }: { names: string[] }) => (
  <div style={grid}>
    {names.map((n) => {
      const I = (Icons as unknown as Record<string, React.ComponentType<{ size?: number }>>)[n];
      return (
        <div key={n} className="flex flex-col items-center gap-2 py-2 min-w-0">
          <div className="h-6 flex items-center text-hz-fg-muted">{I ? <I size={18} /> : null}</div>
          <div className="font-hz-mono text-hz-xs text-hz-fg-subtle truncate max-w-full">{n}</div>
        </div>
      );
    })}
  </div>
);

const COMMON = [
  "Search", "Plus", "Close", "Check", "Settings", "Filter", "Copy", "Trash", "Edit", "Save", "Download", "Upload",
  "Refresh", "MoreHorizontal", "ExternalLink", "Link", "Eye", "Lock", "Pin", "Bell", "User", "Home", "Calendar", "Clock",
];
const DEV = [
  "Play", "Pause", "Stop", "Debug", "Rerun", "Breakpoint", "Terminal", "Build", "Rocket", "Test", "Coverage", "Profiler",
  "FileCode", "Folder", "Package", "GitBranch", "GitCommit", "GitMerge", "GitPullRequest", "Diff", "History", "Database", "Server", "Api",
];
const AI = ["Sparkles", "Sparkle", "Bot", "Agent", "Brain", "Wand", "Chat", "Send", "Thinking", "Context", "Token", "Tool"];
const STATUS = ["Info", "Warning", "Error", "Success", "Help", "Loader", "Ban", "ShieldCheck", "Synced", "Offline", "Flag", "Star"];

export const Common = () => <Grid names={COMMON} />;
export const Development = () => <Grid names={DEV} />;
export const AiAndAgents = () => <Grid names={AI} />;
export const Status = () => <Grid names={STATUS} />;

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ background: "var(--color-hz-canvas)" }}>
      <Grid names={[...COMMON.slice(0, 6), ...DEV.slice(0, 6), ...AI.slice(0, 6)]} />
    </div>
  </HorizonProvider>
);
