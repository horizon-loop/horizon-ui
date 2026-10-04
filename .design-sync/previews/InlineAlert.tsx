import { HorizonProvider, InlineAlert } from "@horizonloop/ui";
import type { Tone } from "@horizonloop/ui";

const grid = { padding: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 } as const;
const TONES: { tone: Tone; title: string; body: string }[] = [
  { tone: "neutral", title: "Read-only file", body: "InvoiceService.kt is generated and can't be edited." },
  { tone: "accent", title: "New setting", body: "Format on save is now on by default." },
  { tone: "success", title: "Tests passed", body: "128 tests passed in 14.2 s." },
  { tone: "warning", title: "Deprecated API", body: "RateTable.legacyLookup will be removed in 3.0." },
  { tone: "danger", title: "Migration failed", body: "Column rate_cents already exists." },
  { tone: "info", title: "Indexing", body: "Search results may be incomplete for a few minutes." },
  { tone: "ai", title: "Apollo", body: "A suggested change is ready to review." },
];

export const Default = () => (
  <div style={{ padding: 16 }}>
    <InlineAlert />
  </div>
);

export const Tones = () => (
  <div style={grid}>
    {TONES.map((t) => <InlineAlert key={t.tone} tone={t.tone} title={t.title}>{t.body}</InlineAlert>)}
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...grid, background: "var(--color-hz-canvas)" }}>
      {TONES.map((t) => <InlineAlert key={t.tone} tone={t.tone} title={t.title}>{t.body}</InlineAlert>)}
    </div>
  </HorizonProvider>
);
