import { useRef, type ReactNode, type Ref } from "react";
import { Collapsible as RCollapsible } from "radix-ui";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { CHEVRON, HEADER_BASE } from "./disclosure";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";

export interface CollapsibleProps {
  /** Default "Advanced options". */
  title?: ReactNode;
  /** The disclosed content. */
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  /** Muted text at the end of the header (a count, a hint). */
  meta?: ReactNode;
  /** `default`: a 36px settings row. `caps`: mono-caps group header with a hairline (PropertyGrid). `link`: small muted inline toggle (ErrorCard). */
  variant?: "default" | "caps" | "link";
  /** Wraps the header button, for hosts that need their own semantics around it (a table's header row). */
  wrapTrigger?: (trigger: ReactNode) => ReactNode;
  /** Role of the root element. */
  role?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const TRIGGER = {
  default: "h-9 rounded-hz-control px-2 text-hz-base font-medium text-hz-fg hover:bg-hz-hover-2",
  caps: "h-hz-row px-2 hz-caps text-hz-xs text-hz-fg-subtle hz-hairline-b hover:text-hz-fg",
  link: "w-fit gap-1 rounded-hz-chip text-hz-sm text-hz-fg-muted hover:text-hz-fg",
} as const;
const ICON = { default: CHEVRON, caps: "size-3 shrink-0 hz-transition group-data-[state=open]:rotate-90", link: "size-3.5 shrink-0 hz-transition group-data-[state=open]:rotate-90" } as const;

/** One disclosure: a header button that shows or hides its content with a height transition.
 *
 * @example
 * ```tsx
 * <Collapsible defaultOpen meta="3 options" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/collapsible.md}
 */
export function Collapsible(props: CollapsibleProps) {
  const demo = isDemo(props, ["meta", "wrapTrigger", "role"]);
  const {
    title = demo ? "Advanced options" : undefined,
    children = demo ? <p className="px-2 py-1 text-hz-base text-hz-fg-muted">Timeout 30 s · Retries 3 · Verbose logging off</p> : undefined,
    open, defaultOpen = false, onOpenChange, meta, variant = "default", wrapTrigger, role, className, ref,
  } = props;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const triggerEl = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "Collapsible", element: triggerEl, state: { open: isOpen }, reveals: true, set: setOpen }));
  const trigger = (
    <RCollapsible.Trigger ref={triggerEl} className={cn(HEADER_BASE, TRIGGER[variant])}>
      <Icons.ChevronRight className={ICON[variant]} />
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {meta != null && <span className="shrink-0 text-hz-sm font-normal text-hz-fg-subtle">{meta}</span>}
    </RCollapsible.Trigger>
  );
  return (
    <RCollapsible.Root ref={ref} role={role} open={isOpen} onOpenChange={(o) => setOpen(o)} className={cn("flex flex-col", className)}>
      {wrapTrigger ? wrapTrigger(trigger) : trigger}
      <RCollapsible.Content className="hz-collapsible-motion">{children}</RCollapsible.Content>
    </RCollapsible.Root>
  );
}
