import { Button, CommandPalette, ContextMenu, Dialog, DropdownMenu, FormField, HoverCard, HorizonProvider, Icons, Popover, Sheet, Stack, TextField } from "@horizonloop/ui";
import type { MenuItem } from "@horizonloop/ui";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

/** A box that contains position:fixed overlays (the transform makes it their containing block), so open dialogs stay inside their specimen. */
function Stage({ height = 420, children }: { height?: number; children: (container: HTMLElement | null) => ReactNode }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setEl} className="relative overflow-hidden rounded-hz-card bg-hz-canvas" style={{ height, transform: "translateZ(0)" }}>
      <div className="p-4"><span className="text-hz-sm text-hz-fg-muted">Workspace content behind the overlay</span></div>
      {el && children(el)}
    </div>
  );
}

const themed = (label: string, theme: "light" | "dark", node: ReactNode, wide = true) => (
  <Specimen label={label} wide={wide}>
    <HorizonProvider theme={theme} className="rounded-hz-card p-4">{node}</HorizonProvider>
  </Specimen>
);

/** Modal specimens are open only in single-section mode (screenshots). In the gallery they start closed with a working trigger, so a modal never traps the page. */
const SINGLE = typeof location === "undefined" || new URLSearchParams(location.search).has("section");

function useModalSpecimen() {
  const [open, setOpen] = useState(SINGLE);
  return { open, onOpenChange: setOpen, close: () => setOpen(false), trigger: SINGLE ? null : undefined };
}

function DialogStage() {
  const m = useModalSpecimen();
  return (
    <Stage>
      {(container) => <Dialog open={m.open} onOpenChange={m.onOpenChange} container={container} trigger={m.trigger} />}
    </Stage>
  );
}

function DialogVariants() {
  const m = useModalSpecimen();
  return (
    <Stage height={380}>
      {(c) => (
        <Dialog
          open={m.open} onOpenChange={m.onOpenChange} container={c} trigger={m.trigger} size="sm" dismissible={false}
          title="Delete 12 files?" description="This removes them from the working tree."
          footer={<><Button variant="ghost" onClick={m.close}>Cancel</Button><Button variant="danger" onClick={m.close}>Delete</Button></>}
        >
          <span className="text-hz-fg-muted">Not dismissible: no close button, Escape and outside clicks are ignored.</span>
        </Dialog>
      )}
    </Stage>
  );
}

/** Gallery only: a button opens a controlled palette (⌘K works too). Single-section mode (screenshots) leaves it closed so it never covers the inline specimens. */
function PaletteDialogSpecimen() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open command palette</Button>
      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}

function SheetStage({ side }: { side: "right" | "left" | "bottom" }) {
  const m = useModalSpecimen();
  return (
    <Stage height={380}>
      {(container) => <Sheet open={m.open} onOpenChange={m.onOpenChange} container={container} trigger={m.trigger} side={side} width={240} />}
    </Stage>
  );
}

const sheetPair = (label: string, side: "right" | "left" | "bottom") => (
  <Specimen label={label} wide>
    <div className="grid grid-cols-2 gap-4">
      {(["light", "dark"] as const).map((t) => (
        <HorizonProvider key={t} theme={t} className="rounded-hz-card p-4"><SheetStage side={side} /></HorizonProvider>
      ))}
    </div>
  </Specimen>
);

/** Anchored overlays measure their trigger when they mount; wait for the page layout to settle first. */
function useSettled() {
  const [settled, setSettled] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSettled(true), 120); return () => clearTimeout(t); }, []);
  return settled;
}

function PopoverSpecimens() {
  const settled = useSettled();
  return (
    <div className="grid grid-cols-2 gap-8" style={{ minHeight: 280 }}>
      <div className="flex flex-col items-start gap-3">
        <span className="text-hz-xs text-hz-fg-subtle">No arrow</span>
        <Popover open={settled} onOpenChange={() => {}} side="right" />
      </div>
      <div className="flex flex-col items-start gap-3" >
        <span className="text-hz-xs text-hz-fg-subtle">Arrow, align center</span>
        <Popover open={settled} onOpenChange={() => {}} side="right" arrow align="center" trigger={<Button variant="secondary" leading={<Icons.Filter />}>Filter</Button>}>
          <FormField label="Search in"><TextField defaultValue="src/components" /></FormField>
        </Popover>
      </div>
    </div>
  );
}

function HoverSpecimens() {
  const settled = useSettled();
  return (
    <div className="flex" style={{ minHeight: 250 }}>
      <HoverCard open={settled} onOpenChange={() => {}} />
    </div>
  );
}

/** Menu specimens: a dropdown with a submenu open and a context menu. Open only in single-section mode (R62); in the gallery they start closed and the triggers work. */
const dropdownItems: MenuItem[] = [
  { id: "copy-path", label: "Copy path", icon: <Icons.Copy />, shortcut: "⌘⇧C" },
  { id: "copy-link", label: "Copy link", icon: <Icons.Link /> },
  { id: "open-window", label: "Open in new window", icon: <Icons.ExternalLink />, disabled: true },
  {
    type: "submenu", id: "edit", label: "Edit", icon: <Icons.Edit />, defaultOpen: SINGLE,
    items: [
      { id: "rename", label: "Rename", shortcut: "F2" },
      { id: "duplicate", label: "Duplicate", shortcut: "⌘D" },
      { id: "move", label: "Move to…" },
    ],
  },
  { type: "separator", id: "s1" },
  { type: "checkbox", id: "wrap", label: "Wrap lines", checked: true },
  { type: "checkbox", id: "minimap", label: "Minimap", checked: false },
  { type: "separator", id: "s2" },
  { id: "delete", label: "Delete", icon: <Icons.Trash />, danger: true },
];

function DropdownSpecimen() {
  const settled = useSettled();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (SINGLE && settled) setOpen(true); }, [settled]);
  return (
    <div style={{ minHeight: 400 }}>
      <DropdownMenu open={open} onOpenChange={(o) => { if (!SINGLE) setOpen(o); }} modal={false} items={dropdownItems} />
    </div>
  );
}

function ContextSpecimen() {
  const settled = useSettled();
  const target = useRef<HTMLDivElement>(null);
  const [tier, setTier] = useState("apollo-balanced");
  useEffect(() => {
    const el = target.current;
    if (!SINGLE || !settled || !el) return;
    const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 30 }));
  }, [settled]);
  const items: MenuItem[] = [
    { id: "cut", label: "Cut", icon: <Icons.Cut />, shortcut: "⌘X" },
    { id: "copy", label: "Copy", icon: <Icons.Copy />, shortcut: "⌘C" },
    { id: "paste", label: "Paste", icon: <Icons.Clipboard />, shortcut: "⌘V", disabled: true },
    { type: "separator", id: "s1" },
    { type: "label", id: "model", label: "Model" },
    { type: "radio", id: "tier", value: tier, onValueChange: setTier, options: [{ value: "apollo-fast", label: "Apollo Fast" }, { value: "apollo-balanced", label: "Apollo Balanced" }, { value: "apollo-deep", label: "Apollo Deep" }] },
    { type: "separator", id: "s2" },
    { id: "delete", label: "Delete", icon: <Icons.Trash />, danger: true },
  ];
  return (
    <div style={{ minHeight: 400 }}>
      <ContextMenu items={items}>
        <div ref={target} className="flex h-24 w-72 items-center justify-center rounded-hz-card border border-dashed border-hz-line-strong text-hz-sm text-hz-fg-muted">Right-click here</div>
      </ContextMenu>
    </div>
  );
}

const menuPair = (label: string, node: ReactNode) => (
  <Specimen label={label} wide>
    <div className="grid grid-cols-2 gap-4">
      {(["light", "dark"] as const).map((t) => (
        <HorizonProvider key={t} theme={t} className="rounded-hz-card p-4">{node}</HorizonProvider>
      ))}
    </div>
  </Specimen>
);

export const overlaysSections: SectionDef[] = [
  {
    id: "overlays-dialog",
    group: "Overlays",
    title: "Dialog, Sheet",
    render: () => (
      <>
        {themed("Dialog light", "light", <DialogStage />)}
        {themed("Dialog dark", "dark", <DialogStage />)}
        {themed("Dialog not dismissible, light", "light", <DialogVariants />)}
        {themed("Dialog not dismissible, dark", "dark", <DialogVariants />)}
        {sheetPair("Sheet right, light and dark", "right")}
        {sheetPair("Sheet left, light and dark", "left")}
        {sheetPair("Sheet bottom, light and dark", "bottom")}
      </>
    ),
  },
  {
    id: "overlays-command-palette",
    group: "Overlays",
    title: "CommandPalette",
    render: () => (
      <>
        {themed("Query with matches, light", "light", <CommandPalette inline defaultQuery="rate" hotkey={false} />)}
        {themed("Query with matches, dark", "dark", <CommandPalette inline defaultQuery="rate" hotkey={false} />)}
        {themed("Empty query, grouped, light", "light", <CommandPalette inline hotkey={false} />)}
        {themed("Empty query, grouped, dark", "dark", <CommandPalette inline hotkey={false} />)}
        {themed("No results, light", "light", <CommandPalette inline defaultQuery="zzq" hotkey={false} />)}
        {themed("No results, dark", "dark", <CommandPalette inline defaultQuery="zzq" hotkey={false} />)}
        <Specimen label="Dialog form: press ⌘K or Ctrl+K, or use the button" wide>
          <PaletteDialogSpecimen />
        </Specimen>
      </>
    ),
  },
  {
    id: "overlays-popover",
    group: "Overlays",
    title: "Popover, HoverCard",
    render: () => (
      <>
        {themed("HoverCard light", "light", <HoverSpecimens />, false)}
        {themed("HoverCard dark", "dark", <HoverSpecimens />, false)}
        {themed("Popover light", "light", <PopoverSpecimens />)}
        {themed("Popover dark", "dark", <PopoverSpecimens />)}
      </>
    ),
  },
  {
    id: "overlays-menus",
    group: "Overlays",
    title: "DropdownMenu, ContextMenu",
    render: () => (
      <>
        {menuPair("DropdownMenu with submenu open, light and dark", <DropdownSpecimen />)}
        {menuPair("ContextMenu, light and dark", <ContextSpecimen />)}
      </>
    ),
  },
];
