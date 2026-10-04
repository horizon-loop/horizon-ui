import { HorizonProvider, Icons, Inline, Stack } from "@horizonloop/ui";

const pad = { padding: 16, width: 340 } as const;
const chip = "bg-hz-inset rounded-hz-chip px-2 py-1 text-hz-sm text-hz-fg";
const box = { boxShadow: "inset 0 0 0 1px var(--color-hz-line)" } as const;

export const Chips = () => (
  <div style={pad}>
    <Inline gap={2}>
      <span className={chip}>main</span>
      <span className={chip}>+12 −4</span>
      <span className={chip}>3 files</span>
    </Inline>
  </div>
);

export const Justify = () => (
  <div style={pad}>
    <Stack gap={2}>
      {(["start", "center", "end", "between"] as const).map((j) => (
        <Inline key={j} gap={2} justify={j} className="bg-hz-surface rounded-hz-field p-2" style={box}>
          <span className="font-hz-mono text-hz-xs text-hz-fg-subtle">{j}</span>
          <span className={chip}>Run</span>
        </Inline>
      ))}
    </Stack>
  </div>
);

export const Wrap = () => (
  <div style={{ ...pad, width: 260 }}>
    <Inline gap={2} wrap>
      {["billing", "invoices", "rate-table", "tax", "refactor", "tests", "api", "ledger"].map((t) => (
        <span key={t} className={chip}>{t}</span>
      ))}
    </Inline>
  </div>
);

export const IconAndLabel = () => (
  <div style={pad}>
    <Stack gap={2}>
      <Inline gap={2} className="text-hz-sm text-hz-fg"><Icons.GitBranch size={14} /><span>feature/rate-table</span></Inline>
      <Inline gap={2} className="text-hz-sm text-hz-success"><Icons.Success size={14} /><span>42 tests passed</span></Inline>
      <Inline gap={2} className="text-hz-sm text-hz-fg-muted"><Icons.Clock size={14} /><span>Updated 2m ago</span></Inline>
    </Stack>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Stack gap={3}>
        <Inline gap={2}><span className={chip}>main</span><span className={chip}>+12 −4</span></Inline>
        <Inline gap={2} justify="between"><span className="text-hz-sm text-hz-fg-muted">Branch</span><span className="font-hz-mono text-hz-sm text-hz-fg">feature/rate-table</span></Inline>
      </Stack>
    </div>
  </HorizonProvider>
);
