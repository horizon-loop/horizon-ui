import { Collapsible, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16, width: 380, display: "flex", flexDirection: "column", gap: 8 } as const;
const body = "px-2 py-1 text-hz-base text-hz-fg-muted";

export const Open = () => (
  <div style={pad}>
    <Collapsible defaultOpen meta="3 options" />
  </div>
);

export const Closed = () => (
  <div style={pad}>
    <Collapsible title="Environment variables" meta="4">
      <p className={body}>BILLING_REGION, RATE_TABLE_VERSION, RETRY_LIMIT, WEBHOOK_URL</p>
    </Collapsible>
    <Collapsible title="Retry policy">
      <p className={body}>3 attempts with exponential backoff.</p>
    </Collapsible>
  </div>
);

export const CapsGroup = () => (
  <div style={pad}>
    <Collapsible variant="caps" title="Layout" defaultOpen>
      <p className={body}>Width 320 · Height auto · Padding 16</p>
    </Collapsible>
    <Collapsible variant="caps" title="Typography">
      <p className={body}>Inter 13 / 20</p>
    </Collapsible>
  </div>
);

export const InlineLink = () => (
  <div style={pad}>
    <p className="text-hz-base text-hz-fg">InvoiceService.kt now reads rates from RateTable.</p>
    <Collapsible variant="link" title="Show details" defaultOpen>
      <p className={body}>2 call sites updated, 1 deprecated helper removed, tests unchanged.</p>
    </Collapsible>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Collapsible defaultOpen meta="3 options" />
      <Collapsible title="Environment variables" meta="4">
        <p className={body}>BILLING_REGION, RATE_TABLE_VERSION</p>
      </Collapsible>
    </div>
  </HorizonProvider>
);
