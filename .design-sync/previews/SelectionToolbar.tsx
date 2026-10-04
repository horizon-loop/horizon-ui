import { HorizonProvider, SelectionToolbar } from "@horizonloop/ui";

const center = { display: "flex", justifyContent: "center", padding: "24px 16px" } as const;

export const Above = () => (
  <HorizonProvider reducedMotion><div style={center}><SelectionToolbar onAction={() => {}} /></div></HorizonProvider>
);

export const BelowWithShortcuts = () => (
  <HorizonProvider reducedMotion>
    <div style={center}>
      <SelectionToolbar
        anchor="below"
        text="rates.lookup(currency)"
        actions={[{ id: "ask", label: "Ask", ai: true, shortcut: "⌘L" }, { id: "explain", label: "Explain", ai: true }, { id: "copy", label: "Copy", shortcut: "⌘C" }]}
      />
    </div>
  </HorizonProvider>
);

export const PlainActions = () => (
  <HorizonProvider reducedMotion>
    <div style={center}>
      <SelectionToolbar
        text="MissingRateException"
        actions={[{ id: "rename", label: "Rename", shortcut: "F2" }, { id: "find", label: "Find references" }, { id: "copy", label: "Copy", shortcut: "⌘C" }]}
      />
    </div>
  </HorizonProvider>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark" reducedMotion>
    <div style={{ ...center, background: "var(--color-hz-canvas)", paddingBottom: 40 }}><SelectionToolbar /></div>
  </HorizonProvider>
);
