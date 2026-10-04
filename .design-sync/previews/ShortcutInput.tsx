import { HorizonProvider, ShortcutInput } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 380 } as const;
const row = "flex items-center justify-between gap-3 text-hz-sm text-hz-fg";

export const Default = () => (
  <div style={col}>
    <div className={row}>Find action <ShortcutInput defaultValue={["⌘", "⇧", "A"]} /></div>
    <div className={row}>Run tests <ShortcutInput defaultValue={["⌃", "R"]} /></div>
    <div className={row}>Ask Apollo <ShortcutInput defaultValue={["⌘", "J"]} /></div>
    <div className={row}>Toggle terminal <ShortcutInput defaultValue={[]} /></div>
  </div>
);

export const States = () => (
  <div style={col}>
    <div className={row}>Focused <ShortcutInput state="focused" defaultValue={["⌘", "⇧", "P"]} /></div>
    <div className={row}>Conflict <ShortcutInput validation="error" defaultValue={["⌘", "S"]} /></div>
    <div className={row}>Disabled <ShortcutInput disabled defaultValue={["⌘", "Q"]} /></div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <div className={row}>Find action <ShortcutInput defaultValue={["⌘", "⇧", "A"]} /></div>
      <div className={row}>Run tests <ShortcutInput defaultValue={["⌃", "R"]} /></div>
      <div className={row}>Toggle terminal <ShortcutInput defaultValue={[]} /></div>
    </div>
  </HorizonProvider>
);
