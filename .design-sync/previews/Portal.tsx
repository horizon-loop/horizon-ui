import { useState } from "react";
import { Badge, HorizonProvider, Icons, Inline, Portal, Stack } from "@horizonloop/ui";

const pad = { padding: 16, width: 380 } as const;
const target = {
  minHeight: 56,
  padding: 12,
  border: "1px dashed var(--color-hz-line-strong)",
} as const;

/** Source panel clips its content; the badge is portalled into the target slot below. */
const PortalDemo = () => {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <Stack gap={3}>
      <div className="bg-hz-surface rounded-hz-field p-3" style={{ overflow: "hidden", height: 44, boxShadow: "inset 0 0 0 1px var(--color-hz-line)" }}>
        <Inline gap={2} className="text-hz-sm text-hz-fg">
          <Icons.FileCode size={14} />
          <span>InvoiceService.kt</span>
          <span className="text-hz-xs text-hz-fg-subtle">renders the badge via Portal</span>
        </Inline>
        {slot && (
          <Portal container={slot}>
            <Badge tone="success" variant="soft" icon={<Icons.Success />}>42 tests passed</Badge>
          </Portal>
        )}
      </div>
      <div className="rounded-hz-field" style={target} ref={setSlot}>
        <div className="font-hz-mono text-hz-xs text-hz-fg-subtle mb-2">portal target</div>
      </div>
    </Stack>
  );
};

export const IntoContainer = () => (
  <div style={pad}>
    <PortalDemo />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <PortalDemo />
    </div>
  </HorizonProvider>
);
