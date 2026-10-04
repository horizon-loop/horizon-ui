import { HorizonProvider, Icons, Inline, Kbd, Stack, VisuallyHidden } from "@horizonloop/ui";

const pad = { padding: 16, width: 360 } as const;
const iconBtn = "hz-key rounded-hz-key size-hz-key inline-flex items-center justify-center text-hz-fg";

export const IconButtonLabel = () => (
  <div style={pad}>
    <Inline gap={3}>
      <button type="button" className={iconBtn}>
        <Icons.Play size={16} />
        <VisuallyHidden>Run tests</VisuallyHidden>
      </button>
      <Stack gap={1}>
        <span className="text-hz-sm text-hz-fg">Icon-only key</span>
        <span className="text-hz-xs text-hz-fg-muted">Screen readers announce “Run tests”</span>
      </Stack>
    </Inline>
  </div>
);

export const StatusAnnouncement = () => (
  <div style={pad}>
    <Inline gap={3}>
      <span className="hz-live-dot" />
      <span className="text-hz-sm text-hz-fg">Apollo · Balanced</span>
      <VisuallyHidden>Agent status: running</VisuallyHidden>
    </Inline>
    <div className="text-hz-xs text-hz-fg-muted mt-2">Hidden text adds “Agent status: running” to the accessible name.</div>
  </div>
);

export const ShortcutHint = () => (
  <div style={pad}>
    <Inline gap={2}>
      <span className="text-hz-sm text-hz-fg">Command palette</span>
      <Kbd keys={["⌘", "K"]} />
      <VisuallyHidden>Command K</VisuallyHidden>
    </Inline>
    <div className="text-hz-xs text-hz-fg-muted mt-2">Keycap glyphs are read as “Command K”.</div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <Inline gap={3}>
        <button type="button" className={iconBtn}>
          <Icons.Search size={16} />
          <VisuallyHidden>Search files</VisuallyHidden>
        </button>
        <span className="text-hz-xs text-hz-fg-muted">Screen readers announce “Search files”</span>
      </Inline>
    </div>
  </HorizonProvider>
);
