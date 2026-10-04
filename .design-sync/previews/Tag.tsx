import { HorizonProvider, Icons, Tag } from "@horizonloop/ui";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 16 } as const;
const noop = () => {};

export const Plain = () => (
  <div style={row}>
    <Tag>frontend</Tag>
    <Tag>billing</Tag>
    <Tag>infra</Tag>
    <Tag>needs-review</Tag>
  </div>
);

export const Categories = () => (
  <div style={row}>
    <Tag color="cat-1">payments</Tag>
    <Tag color="cat-2">ledger</Tag>
    <Tag color="cat-3">auth</Tag>
    <Tag color="cat-4">reports</Tag>
    <Tag color="cat-5">webhooks</Tag>
    <Tag color="cat-6">web-console</Tag>
    <Tag color="cat-7">data</Tag>
    <Tag color="cat-8">docs</Tag>
  </div>
);

export const Removable = () => (
  <div style={row}>
    <Tag onRemove={noop}>infra</Tag>
    <Tag color="cat-4" onRemove={noop}>billing-api</Tag>
    <Tag color="cat-2" onRemove={noop}>owner: Ada Lovelace</Tag>
    <Tag color="cat-6" onRemove={noop}>status: failing</Tag>
  </div>
);

export const WithIcons = () => (
  <div style={row}>
    <Tag icon={<Icons.GitBranch />}>release/2.4</Tag>
    <Tag icon={<Icons.Bot />}>Apollo</Tag>
    <Tag icon={<Icons.FileCode />}>InvoiceService.kt</Tag>
    <Tag icon={<Icons.Test />}>tests</Tag>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, background: "var(--color-hz-canvas)" }}>
      <Tag>frontend</Tag>
      <Tag color="cat-1">payments</Tag>
      <Tag color="cat-4" onRemove={noop}>billing-api</Tag>
      <Tag icon={<Icons.GitBranch />}>release/2.4</Tag>
      <Tag color="cat-6">web-console</Tag>
    </div>
  </HorizonProvider>
);
