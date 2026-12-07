import { useRef, type ReactNode, type Ref } from "react";
import { Accordion as RAccordion } from "radix-ui";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { CHEVRON_FLIP, HEADER_BASE } from "./disclosure";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { setRefs } from "../../lib/setRefs";
import { itemsOf, useAgentNode } from "../../lib/useAgentNode";

export interface AccordionItem { value: string; title: ReactNode; content: ReactNode; icon?: ReactNode; meta?: ReactNode }
export interface AccordionProps {
  items?: AccordionItem[];
  /** `single` keeps at most one item open. Default `multiple`. */
  type?: "single" | "multiple";
  /** Values of the open items (controlled / uncontrolled). */
  value?: string[];
  defaultValue?: string[];
  /** The open sections, with who opened or closed one (`details.source`); `details.cancel()` keeps them as they were. */
  onValueChange?: (v: string[], details: ChangeDetails) => void;
  variant?: "plain" | "card";
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_ITEMS: AccordionItem[] = [
  { value: "workspace", title: "Workspace", icon: <Icons.Edit />, meta: "4 settings", content: "Font size 13 px, line height 1.5, ligatures on, wrap long lines off." },
  { value: "appearance", title: "Appearance", icon: <Icons.Palette />, meta: "Dark", content: "Theme follows the system. Density is compact. Reduce motion is off." },
  { value: "shortcuts", title: "Shortcuts", icon: <Icons.Keyboard />, content: "12 custom shortcuts. Open the command palette with ⌘K." },
  { value: "agents", title: "Agents", icon: <Icons.Bot />, meta: "Apollo Balanced", content: "Apollo asks before running commands and before writing outside the workspace." },
];

const ITEM = {
  plain: "hz-hairline-b",
  card: "rounded-hz-card bg-hz-surface shadow-hz-1",
} as const;

/** Stacked disclosures. Content slides open; the chevron turns 180 degrees.
 *
 * @example
 * ```tsx
 * <Accordion />
 * ```
 * @see {@link https://horizonui.dev/docs/components/accordion.md}
 */
export function Accordion(props: AccordionProps) {
  const demo = isDemo(props);
  const { items = demo ? DEFAULT_ITEMS : [], type = "multiple", value, defaultValue = demo ? ["workspace"] : [], onValueChange, variant = "plain", className, ref } = props;
  const [open, setOpen] = useControllable<string[]>({ value, defaultValue, onChange: onValueChange });
  const root = useRef<HTMLDivElement>(null);
  const set = (next: string[]) => setOpen(type === "single" ? next.slice(-1) : next, "agent");
  useAgentNode(() => ({
    kind: "Accordion", element: root, state: { value: open },
    items: itemsOf(items.map((it) => ({ value: it.value, label: it.title }))), reveals: items.map((it) => it.value),
    actions: {
      setValue: (v: string[]) => set(v),
      open: (v: string) => set(open.includes(v) ? open : [...open, v]),
      close: (v: string) => set(open.filter((x) => x !== v)),
      toggle: (v: string) => set(open.includes(v) ? open.filter((x) => x !== v) : [...open, v]),
    },
  }));
  const shared = { ref: setRefs(root, ref), className: cn("flex flex-col", variant === "card" && "gap-2", className) };
  const children = items.map((it) => (
    <RAccordion.Item key={it.value} value={it.value} className={cn("overflow-hidden", ITEM[variant])}>
      <RAccordion.Header className="m-0 flex">
        <RAccordion.Trigger className={cn(HEADER_BASE, "min-h-10 px-3 py-2 text-hz-base font-medium text-hz-fg hover:bg-hz-hover-2")}>
          {it.icon != null && <span aria-hidden="true" className="grid shrink-0 place-items-center text-hz-fg-muted [&_svg]:size-4">{it.icon}</span>}
          <span className="min-w-0 flex-1 truncate">{it.title}</span>
          {it.meta != null && <span className="shrink-0 text-hz-sm font-normal text-hz-fg-subtle">{it.meta}</span>}
          <Icons.ChevronDown className={CHEVRON_FLIP} />
        </RAccordion.Trigger>
      </RAccordion.Header>
      <RAccordion.Content className="hz-collapsible-motion">
        <div className="px-3 pb-3 text-hz-md text-hz-fg-muted">{it.content}</div>
      </RAccordion.Content>
    </RAccordion.Item>
  ));
  return type === "single" ? (
    <RAccordion.Root type="single" collapsible value={open[0] ?? ""} onValueChange={(v) => setOpen(v ? [v] : [])} {...shared}>{children}</RAccordion.Root>
  ) : (
    <RAccordion.Root type="multiple" value={open} onValueChange={(v) => setOpen(v)} {...shared}>{children}</RAccordion.Root>
  );
}
