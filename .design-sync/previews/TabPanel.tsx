import { HorizonProvider, Icons, TabPanel, Tabs } from "@horizonloop/ui";

const pad = { padding: 16, width: 480 } as const;
const ITEMS = [
  { value: "changes", label: "Changes", count: 3 },
  { value: "checks", label: "Checks" },
  { value: "notes", label: "Notes" },
];
const row = "flex items-center gap-2 py-1.5 text-hz-base text-hz-fg hz-hairline-b";

const Panels = () => (
  <>
    <TabPanel value="changes">
      <div className="flex flex-col pt-2">
        <div className={row}><Icons.FileCode className="size-4 text-hz-fg-muted" />InvoiceService.kt<span className="ml-auto text-hz-sm text-hz-fg-subtle">+24 −31</span></div>
        <div className={row}><Icons.FileCode className="size-4 text-hz-fg-muted" />RateTable.kt<span className="ml-auto text-hz-sm text-hz-fg-subtle">+58 −0</span></div>
        <div className={row}><Icons.FileText className="size-4 text-hz-fg-muted" />CHANGELOG.md<span className="ml-auto text-hz-sm text-hz-fg-subtle">+3 −0</span></div>
      </div>
    </TabPanel>
    <TabPanel value="checks">
      <div className="flex flex-col gap-2 pt-2 text-hz-base text-hz-fg">
        <span className="flex items-center gap-2"><Icons.Success className="size-4 text-hz-success" />Unit tests · 412 passed</span>
        <span className="flex items-center gap-2"><Icons.Success className="size-4 text-hz-success" />Lint · clean</span>
        <span className="flex items-center gap-2"><Icons.Clock className="size-4 text-hz-fg-muted" />Integration · queued</span>
      </div>
    </TabPanel>
    <TabPanel value="notes">
      <p className="pt-2 text-hz-base text-hz-fg-muted">Apollo moved rate lookups into RateTable and kept the public API of InvoiceService unchanged.</p>
    </TabPanel>
  </>
);

export const ActivePanelChanges = () => (
  <div style={pad}>
    <Tabs aria-label="Review" items={ITEMS} variant="underline" defaultValue="changes"><Panels /></Tabs>
  </div>
);

export const ActivePanelChecks = () => (
  <div style={pad}>
    <Tabs aria-label="Review" items={ITEMS} defaultValue="checks"><Panels /></Tabs>
  </div>
);

export const StandalonePanel = () => (
  <div style={pad}>
    <span className="text-hz-xs text-hz-fg-subtle">Outside Tabs, a TabPanel renders a plain tabpanel region</span>
    <div className="mt-2 rounded-hz-card bg-hz-surface p-3 text-hz-base text-hz-fg"><TabPanel /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Tabs aria-label="Review" items={ITEMS} variant="underline" defaultValue="changes"><Panels /></Tabs>
    </div>
  </HorizonProvider>
);
