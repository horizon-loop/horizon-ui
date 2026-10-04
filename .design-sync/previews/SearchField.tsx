import { HorizonProvider, SearchField } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 340 } as const;

export const Default = () => (
  <div style={col}>
    <SearchField shortcut={["⌘", "K"]} placeholder="Search everywhere" aria-label="Search everywhere" />
    <SearchField defaultValue="rate table" aria-label="Search" />
    <SearchField loading defaultValue="RateTable" aria-label="Searching" />
  </div>
);

export const Sizes = () => (
  <div style={col}>
    <SearchField size="sm" placeholder="Filter files" aria-label="Small" />
    <SearchField size="md" placeholder="Filter files" aria-label="Medium" />
    <SearchField size="lg" placeholder="Filter files" aria-label="Large" />
  </div>
);

export const States = () => (
  <div style={col}>
    <SearchField state="focused" defaultValue="InvoiceService" aria-label="Focused" />
    <SearchField disabled placeholder="Indexing…" aria-label="Disabled" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <SearchField shortcut={["⌘", "K"]} placeholder="Search everywhere" aria-label="Search everywhere" />
      <SearchField defaultValue="rate table" aria-label="Search" />
      <SearchField loading defaultValue="RateTable" aria-label="Searching" />
    </div>
  </HorizonProvider>
);
