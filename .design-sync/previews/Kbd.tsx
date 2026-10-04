import { HorizonProvider, Inline, Kbd, Stack } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

export const Sizes = () => (
  <div style={pad}>
    <Inline gap={4}>
      <Kbd keys={["⌘", "K"]} size="sm" />
      <Kbd keys={["⌘", "K"]} size="md" />
    </Inline>
  </div>
);

export const Combinations = () => (
  <div style={pad}>
    <Inline gap={3} wrap>
      <Kbd keys={["⇧", "⌘", "P"]} />
      <Kbd keys={["Ctrl", "Alt", "L"]} />
      <Kbd keys={["Esc"]} />
      <Kbd keys={["⌥", "↵"]} />
      <Kbd keys={["F5"]} />
    </Inline>
  </div>
);

export const ShortcutList = () => (
  <div style={{ ...pad, width: 300 }}>
    <Stack gap={2}>
      {([
        ["Command palette", ["⌘", "K"]],
        ["Run tests", ["⌃", "⇧", "R"]],
        ["Ask Apollo", ["⌘", "I"]],
        ["Go to file", ["⌘", "P"]],
      ] as const).map(([label, keys]) => (
        <Inline key={label} gap={2} justify="between">
          <span className="text-hz-sm text-hz-fg">{label}</span>
          <Kbd keys={[...keys]} />
        </Inline>
      ))}
    </Stack>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Inline gap={3} wrap>
        <Kbd keys={["⌘", "K"]} />
        <Kbd keys={["⌘", "K"]} size="md" />
        <Kbd keys={["⇧", "⌘", "P"]} />
        <Kbd keys={["Esc"]} />
      </Inline>
    </div>
  </HorizonProvider>
);
