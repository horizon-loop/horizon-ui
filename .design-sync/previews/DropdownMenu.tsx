import { Button, DropdownMenu, HorizonProvider, Icons } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 520, background: "var(--color-hz-canvas)" } as const;

const FILE_ITEMS = [
  { id: "copy-path", label: "Copy path", icon: <Icons.Copy />, shortcut: "⌘⇧C" },
  { id: "copy-link", label: "Copy link", icon: <Icons.Link /> },
  { id: "open-window", label: "Open in new window", icon: <Icons.ExternalLink />, disabled: true },
  {
    type: "submenu", id: "edit", label: "Edit", icon: <Icons.Edit />, defaultOpen: true,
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

const SORT_ITEMS = [
  { type: "label", id: "sort", label: "Sort invoices by" },
  { type: "radio", id: "order", value: "due", onValueChange: () => {}, options: [
    { value: "due", label: "Due date" },
    { value: "amount", label: "Amount" },
    { value: "customer", label: "Customer" },
  ] },
  { type: "separator", id: "s1" },
  { type: "checkbox", id: "paid", label: "Show paid invoices", checked: false },
];

export const Default = () => (
  <div style={stage}>
    <DropdownMenu defaultOpen modal={false} />
  </div>
);

export const SubmenuOpen = () => (
  <div style={stage}>
    <DropdownMenu defaultOpen modal={false} items={FILE_ITEMS} />
  </div>
);

export const CustomTriggerRadio = () => (
  <div style={stage}>
    <DropdownMenu
      defaultOpen
      modal={false}
      items={SORT_ITEMS}
      trigger={<Button variant="secondary" leading={<Icons.SortDesc />} trailing={<Icons.ChevronDown />}>Due date</Button>}
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <DropdownMenu defaultOpen modal={false} items={FILE_ITEMS} />
    </div>
  </HorizonProvider>
);
