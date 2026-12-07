import { createContext, useContext, useMemo } from "react";
import { Tooltip } from "radix-ui";
import { cn } from "../../lib/cn";
import type { Density, Scale, Theme } from "../../lib/types";
import { AgentContext, type AgentHost } from "../../lib/useAgentNode";

export interface HorizonProviderProps {
  theme?: Theme;
  density?: Density;
  /** Whole-UI size: control heights, paddings, gaps, icon sizes, corner radii and (large) the type ramp. Depth,
   * colour and motion are the same at every size, and every clickable size stays >= 24px. It also scales an app's
   * own Tailwind v4 spacing utilities inside the provider (`p-4` is 14px at small, 18px at large); set
   * `[--spacing:0.25rem]` on a wrapper to keep an area at the regular spacing. Default regular. */
  scale?: Scale;
  /** Forces `data-hz-reduced-motion="true"` (disables all HorizonUI animation). */
  reducedMotion?: boolean;
  /** An agent bridge from `createAgent()` (`@horizonloop/ui/agent`): the components below register with it, portals
   * included. Nested providers inherit it; without one, components register nowhere. */
  agent?: AgentHost;
  className?: string;
  style?: React.CSSProperties;
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
}

interface HorizonContextValue { theme: Theme; density: Density; scale: Scale; reducedMotion: boolean }
const HorizonContext = createContext<HorizonContextValue>({ theme: "light", density: "comfortable", scale: "regular", reducedMotion: false });

/** Reads the nearest HorizonProvider's theme, density, scale and reduced-motion setting. */
export function useHorizon(): HorizonContextValue {
  return useContext(HorizonContext);
}

/** Root of a HorizonUI tree: applies tokens via data attributes and provides tooltips. Nestable;
 * unset props inherit from the parent provider (top-level defaults: light / comfortable / regular / false).
 *
 * @example
 * ```tsx
 * <HorizonProvider theme="light" density="comfortable">
 *   <Card title="Build #1284" description="main · 2m 14s">
 *     <Button variant="primary">Deploy</Button>
 *   </Card>
 * </HorizonProvider>
 * ```
 * @see {@link https://horizonui.dev/docs/components/horizon-provider.md}
 */
export function HorizonProvider({
  theme: themeProp,
  density: densityProp,
  scale: scaleProp,
  reducedMotion: reducedMotionProp,
  agent: agentProp,
  className,
  style,
  ref,
  children,
}: HorizonProviderProps) {
  const parent = useContext(HorizonContext);
  const theme = themeProp ?? parent.theme;
  const density = densityProp ?? parent.density;
  const scale = scaleProp ?? parent.scale;
  const reducedMotion = reducedMotionProp ?? parent.reducedMotion;
  const value = useMemo(() => ({ theme, density, scale, reducedMotion }), [theme, density, scale, reducedMotion]);
  const parentAgent = useContext(AgentContext);
  const agent = agentProp ?? parentAgent;
  return (
    <AgentContext.Provider value={agent}>
    <HorizonContext.Provider value={value}>
      <div
        ref={ref}
        className={cn("hz-root bg-hz-canvas", className)}
        style={style}
        data-hz-theme={theme}
        data-hz-density={density}
        data-hz-scale={scale}
        data-hz-reduced-motion={reducedMotion ? "true" : undefined}
      >
        <Tooltip.Provider delayDuration={400} skipDelayDuration={200}>
          {children}
        </Tooltip.Provider>
      </div>
    </HorizonContext.Provider>
    </AgentContext.Provider>
  );
}
