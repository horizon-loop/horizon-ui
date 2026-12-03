import { cn } from "../../lib/cn";
import { isDemo } from "../../lib/demo";

const SIZE = {
  sm: "h-[18px] min-w-[18px] rounded-hz-chip px-1",
  md: "h-[26px] min-w-[26px] rounded-hz-chip px-1.5",
} as const;

export interface KbdProps {
  keys?: string[];
  size?: keyof typeof SIZE;
  className?: string;
  ref?: React.Ref<HTMLSpanElement>;
}

/** Keyboard shortcut rendered as keycaps.
 *
 * @example
 * ```tsx
 * <Inline gap={4}>
 *   <Kbd keys={["⌘", "K"]} size="sm" />
 *   <Kbd keys={["⌘", "K"]} size="md" />
 * </Inline>
 * ```
 * @see {@link https://horizonui.dev/docs/components/kbd.md}
 */
export function Kbd(props: KbdProps) {
  const demo = isDemo(props);
  const { keys = demo ? ["⌘", "K"] : [], size = "sm", className, ref } = props;
  return (
    <span ref={ref} className={cn("inline-flex items-center gap-0.5", className)}>
      {keys.map((k, i) => (
        <kbd
          key={`${k}-${i}`}
          className={cn("inline-flex items-center justify-center bg-hz-key shadow-hz-key text-hz-xs font-hz-mono text-hz-fg-muted", SIZE[size])}
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}
