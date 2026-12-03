import { useRef } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { HIGHLIGHT } from "../actions/selected";
import { DISABLED_ATTR } from "../../lib/disabled";
import { useControllable } from "../../lib/useControllable";
import { useRoving } from "../../lib/useRoving";
import { Counter } from "../data/Counter";
import { Tooltip } from "../overlays/Tooltip";
import { DEMO_STRIPE_LEFT, DEMO_STRIPE_RIGHT } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface StripeItem { id: string; label: string; icon: ReactNode; badge?: number; disabled?: boolean }
export interface DockBarProps {
  side?: "left" | "right";
  top?: StripeItem[];
  bottom?: StripeItem[];
  /** The open tool window; `null` means none. Uncontrolled when omitted. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Several tool windows open at once, controlled: the pressed ids. When set, `active` is ignored and clicks report through `onPress`. */
  pressed?: string[];
  /** A click on an item: `next` is whether it should now be pressed. */
  onPress?: (id: string, next: boolean) => void;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const BUTTON = "relative grid size-8 shrink-0 place-items-center rounded-hz-field text-hz-fg-muted hz-focus-ring hz-transition hover:bg-hz-hover hover:text-hz-fg [&_svg]:size-4";
const ACTIVE = `${HIGHLIGHT} hover:bg-hz-key-hover`;
const OPPOSITE = { left: "right", right: "left" } as const;

/** Slim tool-window launcher on the canvas. One tab stop; arrow keys move between buttons. Clicking the open one closes it. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * const LEFT = {
 *   top: [
 *     { id: "files", label: "Files", icon: <Icons.FolderTree /> },
 *     { id: "history", label: "History", icon: <Icons.GitCommit /> },
 *     { id: "outline", label: "Outline", icon: <Icons.Tree /> },
 *   ],
 *   bottom: [
 *     { id: "console", label: "Console", icon: <Icons.Terminal /> },
 *     { id: "issues", label: "Issues", icon: <Icons.Warning />, badge: 3 },
 *   ],
 * };
 *
 * <>
 *   <DockBar top={LEFT.top} bottom={LEFT.bottom} defaultActive="files" />
 *   <DockPanel className="w-64" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/dock-bar.md}
 */
export function DockBar(props: DockBarProps) {
  const demo = isDemo(props, ["pressed"]);
  const {
    side = "left", top: topProp, bottom: bottomProp, active, defaultActive, onActiveChange, pressed, onPress, className, ref,
  } = props;
  const [current, setCurrent] = useControllable<string | null>({ value: active, defaultValue: defaultActive ?? null, onChange: onActiveChange });
  const stripe = side === "left" ? DEMO_STRIPE_LEFT : DEMO_STRIPE_RIGHT;
  const top = topProp ?? (demo ? stripe.top : []);
  const bottom = bottomProp ?? (demo ? stripe.bottom : []);
  const bar = useRef<HTMLDivElement>(null);
  const all = [...top, ...bottom];
  const ids = all.map((i) => i.id);
  const isOn = (id: string) => (pressed ? pressed.includes(id) : id === current);
  const roving = useRoving({
    ids, disabled: (id) => !!all.find((i) => i.id === id)?.disabled, containerRef: bar, attr: "data-item-id",
    selectedId: pressed ? pressed[0] : current ?? undefined,
  });
  const render = (item: StripeItem) => {
    const on = isOn(item.id);
    return (
      <Tooltip key={item.id} content={item.label} shortcut={[]} side={OPPOSITE[side]}>
        <button
          type="button"
          data-item-id={item.id}
          disabled={item.disabled}
          aria-label={item.badge != null ? `${item.label}, ${item.badge}` : item.label}
          aria-pressed={on}
          tabIndex={roving.tabId === item.id ? 0 : -1}
          onFocus={() => roving.onItemFocus(item.id)}
          onClick={() => (pressed ? onPress?.(item.id, !on) : setCurrent(on ? null : item.id))}
          className={cn(BUTTON, DISABLED_ATTR, on && ACTIVE)}
        >
          {item.icon}
          {item.badge != null && <Counter count={item.badge} className="absolute -right-0.5 -top-0.5 h-3.5 min-w-3.5 px-0.5" />}
        </button>
      </Tooltip>
    );
  };
  return (
    <nav
      ref={ref}
      aria-label={side === "left" ? "Left tool windows" : "Right tool windows"}
      className={cn("flex w-11 shrink-0 flex-col py-1", className)}
    >
      <div
        ref={bar}
        role="toolbar"
        aria-orientation="vertical"
        aria-label={side === "left" ? "Left tool window buttons" : "Right tool window buttons"}
        onKeyDown={roving.onKeyDown}
        className="flex min-h-0 flex-1 flex-col items-center gap-1"
      >
        {top.map(render)}
        <span className="flex-1" />
        {bottom.map(render)}
      </div>
    </nav>
  );
}
