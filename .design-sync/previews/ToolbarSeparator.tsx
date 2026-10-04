import { HorizonProvider, Icons, Key, Toolbar, ToolbarSeparator } from "@horizonloop/ui";

const pad = { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, padding: 16 } as const;
const caption = "text-hz-xs text-hz-fg-muted";

export const GroupingKeys = () => (
  <div style={pad}>
    <Toolbar aria-label="Edit tools">
      <Key label="Undo" icon={<Icons.Undo />} />
      <Key label="Redo" icon={<Icons.Redo />} />
      <ToolbarSeparator />
      <Key label="Cut" icon={<Icons.Cut />} />
      <Key label="Copy" icon={<Icons.Copy />} />
      <Key label="Paste" icon={<Icons.Clipboard />} />
      <ToolbarSeparator />
      <Key label="Delete" icon={<Icons.Trash />} tone="danger" />
    </Toolbar>
    <span className={caption}>Engraved separators split history, clipboard and destructive groups.</span>
  </div>
);

export const WithAndWithout = () => (
  <div style={pad}>
    <span className={caption}>Without separator</span>
    <Toolbar size="sm" aria-label="Without separators">
      <Key label="Run" icon={<Icons.Play />} />
      <Key label="Debug" icon={<Icons.Debug />} />
      <Key label="Zoom in" icon={<Icons.ZoomIn />} />
      <Key label="Zoom out" icon={<Icons.ZoomOut />} />
    </Toolbar>
    <span className={caption}>With separator</span>
    <Toolbar size="sm" aria-label="With separators">
      <Key label="Run" icon={<Icons.Play />} />
      <Key label="Debug" icon={<Icons.Debug />} />
      <ToolbarSeparator />
      <Key label="Zoom in" icon={<Icons.ZoomIn />} />
      <Key label="Zoom out" icon={<Icons.ZoomOut />} />
    </Toolbar>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)", paddingBottom: 40 }}>
      <Toolbar aria-label="Edit tools">
        <Key label="Undo" icon={<Icons.Undo />} />
        <Key label="Redo" icon={<Icons.Redo />} />
        <ToolbarSeparator />
        <Key label="Cut" icon={<Icons.Cut />} />
        <Key label="Copy" icon={<Icons.Copy />} />
        <ToolbarSeparator />
        <Key label="Delete" icon={<Icons.Trash />} tone="danger" />
      </Toolbar>
    </div>
  </HorizonProvider>
);
