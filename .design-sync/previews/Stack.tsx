import { HorizonProvider, Inline, Stack } from "@horizonloop/ui";

const pad = { padding: 16, width: 320 } as const;
const chip = "bg-hz-inset rounded-hz-chip px-2 py-1 text-hz-sm text-hz-fg";

export const BuildSummary = () => (
  <div style={pad}>
    <Stack gap={3}>
      <Stack gap={1}>
        <span className="text-hz-md font-medium text-hz-fg">Build #1284</span>
        <span className="text-hz-xs text-hz-fg-subtle">Succeeded in 14s</span>
      </Stack>
      <Inline gap={2} justify="between">
        <span className="text-hz-sm text-hz-fg-muted">Branch</span>
        <span className="font-hz-mono text-hz-sm text-hz-fg">feature/rate-table</span>
      </Inline>
      <Inline gap={2} justify="between">
        <span className="text-hz-sm text-hz-fg-muted">Tests</span>
        <span className="font-hz-mono text-hz-sm text-hz-fg">42 passed</span>
      </Inline>
    </Stack>
  </div>
);

export const Gaps = () => (
  <div style={{ padding: 16 }}>
    <Inline gap={6} align="start">
      {([1, 3, 6] as const).map((g) => (
        <Stack key={g} gap={g}>
          <span className="font-hz-mono text-hz-xs text-hz-fg-subtle">gap {g}</span>
          <span className={chip}>InvoiceService</span>
          <span className={chip}>RateTable</span>
          <span className={chip}>TaxRule</span>
        </Stack>
      ))}
    </Inline>
  </div>
);

export const Alignment = () => (
  <div style={{ padding: 16 }}>
    <Inline gap={4} align="start">
      {(["start", "center", "end"] as const).map((a) => (
        <Stack key={a} gap={2} align={a} className="bg-hz-surface rounded-hz-field p-3" style={{ width: 120, boxShadow: "inset 0 0 0 1px var(--color-hz-line)" }}>
          <span className="font-hz-mono text-hz-xs text-hz-fg-subtle">{a}</span>
          <span className={chip}>main</span>
          <span className={chip}>+12 −4</span>
        </Stack>
      ))}
    </Inline>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Stack gap={3}>
        <Stack gap={1}>
          <span className="text-hz-md font-medium text-hz-fg">Build #1284</span>
          <span className="text-hz-xs text-hz-fg-subtle">Succeeded in 14s</span>
        </Stack>
        <Inline gap={2}><span className={chip}>main</span><span className={chip}>+12 −4</span></Inline>
      </Stack>
    </div>
  </HorizonProvider>
);
