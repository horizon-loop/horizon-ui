import { HorizonProvider, Icons, StatusBar, StatusBarItem } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 10, padding: 16 } as const;
const bar = "overflow-hidden rounded-hz-card";
const cap = "text-hz-xs text-hz-fg-subtle";

export const Tones = () => (
  <div style={col}>
    <span className={cap}>Every tone, as items in a status bar</span>
    <div className={bar}>
      <StatusBar
        left={<StatusBarItem>neutral</StatusBarItem>}
        right={(["accent", "success", "warning", "danger", "info", "ai"] as const).map((tone) => (
          <StatusBarItem key={tone} tone={tone}>{tone}</StatusBarItem>
        ))}
      />
    </div>
  </div>
);

export const WithIcons = () => (
  <div style={col}>
    <span className={cap}>Icon + label; clickable items are buttons with a tooltip</span>
    <div className={bar}>
      <StatusBar
        left={<StatusBarItem icon={<Icons.Error />} tone="danger" tooltip="Open problems" onClick={() => {}}>1 error</StatusBarItem>}
        right={
          <>
            <StatusBarItem className="font-hz-mono">42:18</StatusBarItem>
            <StatusBarItem>UTF-8</StatusBarItem>
            <StatusBarItem icon={<Icons.GitBranch />} tooltip="Switch branch" onClick={() => {}}>feature/rate-table</StatusBarItem>
            <StatusBarItem icon={<Icons.Sparkles />} tone="ai">Apollo · idle</StatusBarItem>
          </>
        }
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <div className={bar}>
        <StatusBar
          left={<StatusBarItem icon={<Icons.Warning />} tone="warning">2 warnings</StatusBarItem>}
          right={(["accent", "success", "danger", "info", "ai"] as const).map((tone) => (
            <StatusBarItem key={tone} tone={tone}>{tone}</StatusBarItem>
          ))}
        />
      </div>
    </div>
  </HorizonProvider>
);
