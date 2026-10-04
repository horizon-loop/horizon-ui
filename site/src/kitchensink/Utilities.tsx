import { useState } from "react";
import { Badge, Icons, Inline, Portal, Stack, VisuallyHidden } from "@horizonloop/ui";
import { Specimen } from "../../../playground/src/Section";
import type { SectionDef } from "../../../playground/src/sections/registry";

/** Portal moves its children into another element; here a badge escapes a clipped panel into the dashed slot. */
function PortalDemo() {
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
      <div ref={setSlot} className="rounded-hz-field" style={{ minHeight: 56, padding: 12, border: "1px dashed var(--color-hz-line-strong)" }}>
        <div className="font-hz-mono text-hz-xs text-hz-fg-subtle mb-2">portal target</div>
      </div>
    </Stack>
  );
}

/** The two foundations the playground has no specimen for (they draw nothing of their own). Kitchen sink only. */
export const utilitySections: SectionDef[] = [
  {
    id: "foundations-utilities", group: "Foundations", title: "Portal and VisuallyHidden", render: () => (
      <>
        <Specimen label="Portal: into another container"><PortalDemo /></Specimen>
        <Specimen label="VisuallyHidden: a name for an icon-only key">
          <Inline gap={3} align="center">
            <button type="button" className="hz-key rounded-hz-key size-hz-key inline-flex items-center justify-center text-hz-fg hz-focus-ring">
              <Icons.Play size={16} />
              <VisuallyHidden>Run tests</VisuallyHidden>
            </button>
            <Stack gap={1}>
              <span className="text-hz-sm text-hz-fg">Icon-only key</span>
              <span className="text-hz-xs text-hz-fg-muted">Screen readers announce “Run tests”.</span>
            </Stack>
          </Inline>
        </Specimen>
      </>
    ),
  },
];
