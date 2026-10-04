import { HorizonProvider, Icons, Key, Toolbar, ToolbarSearch, ToolbarSeparator } from "@horizonloop/ui";

const pad = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, padding: 16 } as const;

export const Standalone = () => (
  <div style={pad}>
    <ToolbarSearch />
    <ToolbarSearch width={280} placeholder="Search files and symbols" shortcut={["⌘", "P"]} />
  </div>
);

export const InToolbar = () => (
  <div style={pad}>
    <Toolbar aria-label="Editor tools">
      <Key label="Back" icon={<Icons.ArrowLeft />} />
      <Key label="Forward" icon={<Icons.ArrowRight />} />
      <ToolbarSeparator />
      <ToolbarSearch width={250} placeholder="Search billing-service" shortcut={["⌘", "K"]} />
    </Toolbar>
  </div>
);

export const CompactAndDisabled = () => (
  <div style={pad}>
    <Toolbar size="sm" aria-label="Compact search">
      <ToolbarSearch width={180} placeholder="Find in file" shortcut={["⌘", "F"]} />
    </Toolbar>
    <ToolbarSearch width={220} placeholder="Indexing…" shortcut={["⌘", "K"]} disabled />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <ToolbarSearch />
      <Toolbar aria-label="Editor tools">
        <Key label="Back" icon={<Icons.ArrowLeft />} />
        <ToolbarSeparator />
        <ToolbarSearch width={250} placeholder="Search billing-service" shortcut={["⌘", "K"]} />
      </Toolbar>
    </div>
  </HorizonProvider>
);
