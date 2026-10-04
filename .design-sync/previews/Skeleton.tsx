import { HorizonProvider, Skeleton } from "@horizonloop/ui";

const pad = { padding: 16, display: "flex", flexDirection: "column", gap: 16 } as const;
const row = { display: "flex", alignItems: "center", gap: 12 } as const;

export const Lines = () => (
  <div style={pad}>
    <Skeleton />
  </div>
);

export const Shapes = () => (
  <div style={pad}>
    <div style={row}>
      <Skeleton width={40} height={40} radius="full" />
      <Skeleton width={160} height={14} radius="control" />
      <Skeleton width={120} height={40} radius="card" />
      <Skeleton width={56} height={20} radius="chip" />
    </div>
  </div>
);

export const ListItem = () => (
  <div style={pad}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={row}>
        <Skeleton width={32} height={32} radius="full" />
        <div style={{ flex: 1 }}><Skeleton lines={2} /></div>
      </div>
    ))}
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Skeleton />
      <div style={row}>
        <Skeleton width={40} height={40} radius="full" />
        <Skeleton width={160} height={14} radius="control" />
        <Skeleton width={120} height={40} radius="card" />
      </div>
    </div>
  </HorizonProvider>
);
