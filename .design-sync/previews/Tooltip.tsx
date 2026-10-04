import { Button, HorizonProvider, IconButton, Icons, Tooltip } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 260, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--color-hz-canvas)" } as const;

export const Default = () => (
  <div style={stage}>
    <Tooltip defaultOpen />
  </div>
);

export const WithShortcutBelow = () => (
  <div style={stage}>
    <Tooltip defaultOpen side="bottom" content="Ask Apollo" shortcut={["⌘", "I"]}>
      <IconButton tooltip={false} variant="ghost" icon={<Icons.Sparkles />} label="Ask Apollo" />
    </Tooltip>
  </div>
);

export const TextOnlyRight = () => (
  <div style={stage}>
    <Tooltip defaultOpen side="right" content="Deploys billing-service to staging">
      <Button variant="secondary" leading={<Icons.Rocket />}>Deploy</Button>
    </Tooltip>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <Tooltip defaultOpen />
    </div>
  </HorizonProvider>
);
