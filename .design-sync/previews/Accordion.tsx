import { Accordion, HorizonProvider, Icons } from "@horizonloop/ui";

const pad = { padding: 16, width: 420 } as const;

const BILLING = [
  { value: "rates", title: "Rate tables", icon: <Icons.Table />, meta: "3 regions", content: "EU, US and APAC rate tables are versioned with the release. The RateTable refactor moved lookups out of InvoiceService.kt." },
  { value: "retries", title: "Retry policy", icon: <Icons.Refresh />, meta: "Exponential", content: "Failed charges retry 3 times with 30 s, 2 min and 10 min backoff before the invoice is marked past due." },
  { value: "webhooks", title: "Webhooks", icon: <Icons.Api />, meta: "2 endpoints", content: "invoice.paid and invoice.failed post to the billing-events queue." },
];

export const Plain = () => (
  <div style={pad}>
    <Accordion />
  </div>
);

export const CardSingle = () => (
  <div style={pad}>
    <Accordion items={BILLING} variant="card" type="single" defaultValue={["retries"]} />
  </div>
);

export const MultipleOpen = () => (
  <div style={pad}>
    <Accordion items={BILLING} type="multiple" defaultValue={["rates", "webhooks"]} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, display: "flex", flexDirection: "column", gap: 16, background: "var(--color-hz-canvas)", paddingBottom: 24 }}>
      <Accordion />
      <Accordion items={BILLING} variant="card" type="single" defaultValue={["rates"]} />
    </div>
  </HorizonProvider>
);
