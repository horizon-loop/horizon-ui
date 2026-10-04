import { Divider, HorizonProvider, Inline, Stack } from "@horizonloop/ui";

const pad = { padding: 16, width: 360 } as const;

export const Horizontal = () => (
  <div style={pad}>
    <Stack gap={3}>
      <span className="text-hz-sm text-hz-fg">InvoiceService.kt</span>
      <Divider />
      <span className="text-hz-sm text-hz-fg-muted">RateTable.kt</span>
    </Stack>
  </div>
);

export const Dashed = () => (
  <div style={pad}>
    <Stack gap={3}>
      <span className="text-hz-sm text-hz-fg">Staged · 3 files</span>
      <Divider variant="dashed" />
      <span className="text-hz-sm text-hz-fg-muted">Unstaged · 2 files</span>
    </Stack>
  </div>
);

export const WithLabel = () => (
  <div style={pad}>
    <Stack gap={3}>
      <span className="text-hz-sm text-hz-fg-muted">Refactor RateTable lookup</span>
      <Divider label="Today" />
      <span className="text-hz-sm text-hz-fg-muted">Extract InvoiceService totals</span>
    </Stack>
  </div>
);

export const Vertical = () => (
  <div style={pad}>
    <Inline gap={3} className="h-6">
      <span className="text-hz-sm text-hz-fg-muted">Files</span>
      <Divider orientation="vertical" />
      <span className="text-hz-sm text-hz-fg-muted">Symbols</span>
      <Divider orientation="vertical" />
      <span className="text-hz-sm text-hz-fg-muted">Commits</span>
    </Inline>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Stack gap={4}>
        <Divider />
        <Divider variant="dashed" />
        <Divider label="Yesterday" />
        <Inline gap={3} className="h-6">
          <span className="text-hz-sm text-hz-fg-muted">Files</span>
          <Divider orientation="vertical" />
          <span className="text-hz-sm text-hz-fg-muted">Symbols</span>
        </Inline>
      </Stack>
    </div>
  </HorizonProvider>
);
