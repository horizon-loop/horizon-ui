import { cn } from "../../lib/cn";
import type { ControlSize, ControlState } from "../../lib/types";
import * as Icons from "../../icons/index";
import { DropdownMenu } from "../overlays/DropdownMenu";
import { Button } from "./Button";
import { isDemo } from "../../lib/demo";

export interface SplitMenuItem { label: string; shortcut?: string; onSelect?: () => void }

export interface SplitButtonProps {
  children?: React.ReactNode;
  variant?: "primary" | "secondary";
  size?: ControlSize;
  state?: ControlState;
  disabled?: boolean;
  onClick?: () => void;
  menu?: SplitMenuItem[];
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}

const DEFAULT_MENU: SplitMenuItem[] = [
  { label: "Run tests", shortcut: "⌘R" },
  { label: "Run in watch mode" },
  { label: "Debug", shortcut: "⌘⇧D" },
  { label: "Profile build" },
];

/** Keeps the pressed/hover look on the half that owns it. */
const MAIN = "rounded-r-none";
/** Icon-only, so square: the button's own height (padding rule P6). */
const CHEVRON: Record<ControlSize, string> = {
  sm: "w-hz-control-sm rounded-l-none px-0",
  md: "w-hz-control-md rounded-l-none px-0",
  lg: "w-hz-control-lg rounded-l-none px-0",
};

/** A main action plus a chevron that opens related actions.
 *
 * @example
 * ```tsx
 * const DEPLOY = [
 *   { label: "Deploy to staging", shortcut: "⌘D" },
 *   { label: "Deploy to production" },
 *   { label: "Roll back last release" },
 * ];
 *
 * <>
 *   <SplitButton />
 *   <SplitButton variant="secondary" />
 *   <SplitButton variant="secondary" menu={DEPLOY}>Deploy</SplitButton>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/split-button.md}
 */
export function SplitButton(props: SplitButtonProps) {
  const demo = isDemo(props);
  const {
    children = demo ? "Run tests" : undefined,
    variant = "primary",
    size = "md",
    state,
    disabled,
    onClick,
    menu = demo ? DEFAULT_MENU : [],
    className,
    ref,
  } = props;
  return (
    <div ref={ref} className={cn("inline-flex items-stretch", className)}>
      <Button variant={variant} size={size} state={state} disabled={disabled} onClick={onClick} className={MAIN}>{children}</Button>
      <span
        aria-hidden="true"
        className={cn("w-px self-stretch", variant === "primary" ? "bg-[color-mix(in_oklch,currentColor_30%,transparent)] text-hz-on-ink" : "bg-hz-groove")}
      />
      <DropdownMenu
        align="end"
        items={menu.map((m, i) => ({ id: `item-${i}`, label: m.label, shortcut: m.shortcut, onSelect: m.onSelect }))}
        trigger={
          <Button variant={variant} size={size} disabled={disabled} aria-label="More options" className={CHEVRON[size]}>
            <Icons.ChevronDown />
          </Button>
        }
      />
    </div>
  );
}
