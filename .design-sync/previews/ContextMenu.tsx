import { ContextMenu, HorizonProvider, Icons } from "@horizonloop/ui";

/** Radix context menus have no controlled `open`; a callback ref fires a right-click once the target has laid out. */
const openOnMount = (box: HTMLDivElement | null) => {
  if (!box || box.dataset.opened) return;
  box.dataset.opened = "1";
  setTimeout(() => {
    const el = (box.firstElementChild ?? box) as HTMLElement;
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 30 }));
  }, 150);
};

const stage = { padding: 24, minHeight: 520, background: "var(--color-hz-canvas)" } as const;
const target = "flex h-24 w-72 items-center justify-center rounded-hz-card border border-dashed border-hz-line-strong text-hz-sm text-hz-fg-muted";

const EDITOR_ITEMS = [
  { id: "cut", label: "Cut", icon: <Icons.Cut />, shortcut: "⌘X" },
  { id: "copy", label: "Copy", icon: <Icons.Copy />, shortcut: "⌘C" },
  { id: "paste", label: "Paste", icon: <Icons.Clipboard />, shortcut: "⌘V", disabled: true },
  { type: "separator", id: "s1" },
  { type: "label", id: "model", label: "Model" },
  { type: "radio", id: "tier", value: "apollo-balanced", onValueChange: () => {}, options: [
    { value: "apollo-fast", label: "Apollo Fast" },
    { value: "apollo-balanced", label: "Apollo Balanced" },
    { value: "apollo-deep", label: "Apollo Deep" },
  ] },
  { type: "separator", id: "s2" },
  { id: "delete", label: "Delete", icon: <Icons.Trash />, danger: true },
];

export const FileActions = () => (
  <div style={stage}>
    <div ref={openOnMount} style={{ width: "fit-content" }}>
      <ContextMenu />
    </div>
  </div>
);

export const EditorWithModelRadio = () => (
  <div style={stage}>
    <div ref={openOnMount} style={{ width: "fit-content" }}>
      <ContextMenu items={EDITOR_ITEMS}>
        <div className={target}>Right-click the selection</div>
      </ContextMenu>
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <div ref={openOnMount} style={{ width: "fit-content" }}>
        <ContextMenu items={EDITOR_ITEMS}>
          <div className={target}>Right-click the selection</div>
        </ContextMenu>
      </div>
    </div>
  </HorizonProvider>
);
