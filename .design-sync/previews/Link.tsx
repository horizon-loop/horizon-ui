import { HorizonProvider, Link } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, padding: 16 } as const;

export const Variants = () => (
  <div style={{ ...col, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 20 }}>
    <Link href="#">Open documentation</Link>
    <Link href="https://example.com" external>Release notes</Link>
    <Link href="#" muted>Skip for now</Link>
  </div>
);

export const InlineInText = () => (
  <div style={col}>
    <p className="text-hz-sm text-hz-fg" style={{ margin: 0, maxWidth: 380 }}>
      Apollo refactored <code className="font-mono">InvoiceService.kt</code> to read from the new RateTable.{" "}
      <Link href="#">View the diff</Link> or <Link href="https://example.com" external>read the migration guide</Link>.
    </p>
  </div>
);

export const InFooter = () => (
  <div style={col}>
    <div className="text-hz-xs text-hz-fg-muted" style={{ display: "flex", gap: 16 }}>
      <Link href="#" muted>Privacy</Link>
      <Link href="#" muted>Terms</Link>
      <Link href="https://example.com" external muted>Status page</Link>
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <Link href="#">Open documentation</Link>
      <Link href="https://example.com" external>Release notes</Link>
      <Link href="#" muted>Skip for now</Link>
    </div>
  </HorizonProvider>
);
