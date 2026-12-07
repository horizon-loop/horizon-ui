import { Slider as RSlider } from "radix-ui";
import { useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import type { ControlState } from "../../lib/types";
import { CHOICE_DISABLED } from "./choice";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface SliderProps {
  /** One value = single slider, two = range. */
  value?: number[];
  defaultValue?: number[];
  /** The new values, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: number[], details: ChangeDetails) => void;
  min?: number;
  max?: number;
  step?: number;
  showValue?: boolean;
  /** Classes for the value readout beside the track (a fixed width keeps stacked sliders aligned). */
  valueClassName?: string;
  format?: (v: number) => string;
  marks?: number[];
  disabled?: boolean;
  tone?: "accent" | "ai";
  /** Static look for mocks; "focused" and "pressed" show the value bubble. */
  state?: ControlState;
  className?: string;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

const RANGE = { accent: "bg-hz-accent", ai: "bg-hz-ai" } as const;
const DEFAULT_VALUE = [0.7];
const defaultFormat = (v: number) => v.toFixed(1);

/** Slider with a well track, keycap thumbs and a value bubble while dragging. Two values make a range.
 *
 * @example
 * ```tsx
 * <>
 *   <Slider aria-label="Temperature" defaultValue={[0.7]} />
 *   <Slider aria-label="Context budget" tone="ai" defaultValue={[1.2]} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/slider.md}
 */
export function Slider(props: SliderProps) {
  const demo = isDemo(props);
  const {
    value, min = 0, max = 2, step = 0.1, defaultValue = demo ? DEFAULT_VALUE : [min], onValueChange, showValue = true, valueClassName, format = defaultFormat,
    marks, disabled, tone = "accent", state, className, "aria-label": ariaLabel, ref,
  } = props;
  const [current, setCurrent] = useControllable<number[]>({ value, defaultValue, onChange: onValueChange });
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({
    kind: "Slider", element: self, label: ariaLabel, disabled, state: { value: current.length === 1 ? current[0] : current }, extra: { min, max },
    set: (v: number | number[], s) => setCurrent(Array.isArray(v) ? v : [v], s),
  }));
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const bubble = dragging || focused || state === "focused" || state === "pressed";
  const pct = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div ref={setRefs(self, ref)} className={cn("flex w-full min-w-40 items-center gap-3 text-hz-md text-hz-fg", disabled && CHOICE_DISABLED, className)}>
      <RSlider.Root
        value={current}
        onValueChange={(v) => setCurrent(v)}
        onValueCommit={() => setDragging(false)}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onLostPointerCapture={() => setDragging(false)}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="relative flex h-4 min-w-0 flex-1 touch-none select-none items-center"
      >
        <RSlider.Track className="relative h-1 grow rounded-full bg-hz-well shadow-hz-well">
          <RSlider.Range className={cn("absolute h-full rounded-full", RANGE[tone])} />
          {marks?.map((m) => (
            <span key={m} aria-hidden="true" data-hz-mark="" style={{ left: pct(m) }} className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-hz-line-strong" />
          ))}
        </RSlider.Track>
        {current.map((v, i) => (
          <RSlider.Thumb
            key={i}
            aria-valuetext={format(v)}
            aria-label={ariaLabel ? (current.length > 1 ? `${ariaLabel} ${i === 0 ? "start" : "end"}` : ariaLabel) : undefined}
            onFocus={(e) => {
              let visible = false;
              try { visible = e.currentTarget.matches(":focus-visible"); } catch { /* unsupported selector */ }
              setFocused(visible);
            }}
            data-hz-focused={state === "focused" ? "" : undefined}
            onBlur={() => { setFocused(false); setDragging(false); }}
            className={cn(
              "relative block size-3.5 rounded-full bg-hz-thumb shadow-hz-thumb hz-focus-ring transition-transform duration-[160ms] ease-[var(--hz-ease-spring)]",
              !disabled && "hover:scale-110 active:scale-110",
              state === "hover" && "scale-110",
              state === "pressed" && "scale-110",
            )}
          >
            {bubble && (
              <span
                aria-hidden="true"
                className="hz-animate-fade-in pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-hz-chip bg-hz-ink-fill px-1.5 py-0.5 text-hz-xs text-hz-on-ink shadow-hz-2"
              >
                {format(v)}
              </span>
            )}
          </RSlider.Thumb>
        ))}
      </RSlider.Root>
      {showValue && <span className={cn("min-w-8 text-right font-hz-mono text-hz-sm hz-tabular text-hz-fg-muted", valueClassName)}>{current.map(format).join(" – ")}</span>}
    </div>
  );
}
