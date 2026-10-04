import { HorizonProvider, RunControl, TitleBar } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 8, padding: 16, paddingBottom: 32 } as const;
const cap = "text-hz-xs text-hz-fg-subtle";

export const MacIdle = () => (
  <div style={col}>
    <span className={cap}>mac, idle</span>
    <TitleBar />
  </div>
);

export const ApolloWorking = () => (
  <div style={col}>
    <span className={cap}>mac, Apollo working, Stop key shown</span>
    <TitleBar project="billing" branch="rate-table" aiActive onStop={() => {}} runWidget={<RunControl status="running" />} />
  </div>
);

export const WindowsBuilding = () => (
  <div style={col}>
    <span className={cap}>windows, building</span>
    <TitleBar project="kotlin-service" branch="feature/rate-table" platform="windows" runWidget={<RunControl status="building" />} />
  </div>
);

export const LinuxDebugging = () => (
  <div style={col}>
    <span className={cap}>linux, debugging</span>
    <TitleBar project="billing-api" branch="main" platform="linux" runWidget={<RunControl status="debugging" configuration="billing-service" />} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, gap: 12, background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <TitleBar />
      <TitleBar project="billing" branch="rate-table" aiActive onStop={() => {}} runWidget={<RunControl status="running" />} />
    </div>
  </HorizonProvider>
);
