import { HorizonProvider, Pagination } from "@horizonloop/ui";

const pad = { padding: 16, display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" } as const;
const cap = "text-hz-xs text-hz-fg-subtle";

export const Default = () => (
  <div style={pad}>
    <Pagination />
  </div>
);

export const Positions = () => (
  <div style={pad}>
    <span className={cap}>First page</span>
    <Pagination page={1} pageCount={20} />
    <span className={cap}>Middle</span>
    <Pagination page={10} pageCount={20} />
    <span className={cap}>Last page</span>
    <Pagination page={20} pageCount={20} />
  </div>
);

export const FewPages = () => (
  <div style={pad}>
    <Pagination page={2} pageCount={4} />
  </div>
);

export const WiderSiblings = () => (
  <div style={pad}>
    <Pagination page={10} pageCount={40} siblings={2} />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Pagination />
      <Pagination page={10} pageCount={20} />
    </div>
  </HorizonProvider>
);
