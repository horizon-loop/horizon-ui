import { EditorTabs, HorizonProvider, IconButton, Icons } from "@horizonloop/ui";

const wrap = { padding: 16 } as const;
const shell = "overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const cap = "mb-2 text-hz-xs text-hz-fg-subtle";

export const DirtyPreviewPinned = () => (
  <div style={wrap}>
    <div className={cap}>Dirty, plain, preview (italic) and pinned tabs</div>
    <div className={shell}><EditorTabs /></div>
  </div>
);

export const WithActions = () => (
  <div style={wrap}>
    <div className={shell}>
      <EditorTabs
        defaultActive="rates"
        tabs={[
          { id: "invoice", label: "InvoiceService.kt", kind: "kotlin", dirty: true },
          { id: "rates", label: "RateTable.kt", kind: "kotlin" },
          { id: "test", label: "InvoiceServiceTest.kt", kind: "kotlin" },
          { id: "cfg", label: "service.yaml" },
        ]}
        actions={<><IconButton size="sm" icon={<Icons.PanelRight />} label="Split right" /><IconButton size="sm" icon={<Icons.MoreHorizontal />} label="Tab actions" /></>}
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...wrap, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={shell}><EditorTabs /></div>
    </div>
  </HorizonProvider>
);
