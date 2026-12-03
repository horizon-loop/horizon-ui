import { createContext, useContext, useMemo } from "react";
import { Tooltip } from "radix-ui";
import { cn } from "../../lib/cn";
import type { Density, Theme } from "../../lib/types";

export interface HorizonProviderProps {
  theme?: Theme;
  density?: Density;
  /** Forces `data-hz-reduced-motion="true"` (disables all HorizonUI animation). */
  reducedMotion?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
}

interface HorizonContextValue { theme: Theme; density: Density; reducedMotion: boolean }
const HorizonContext = createContext<HorizonContextValue>({ theme: "light", density: "comfortable", reducedMotion: false });

/** Reads the nearest HorizonProvider's theme, density and reduced-motion setting. */
export function useHorizon(): HorizonContextValue {
  return useContext(HorizonContext);
}

/** Root of a HorizonUI tree: applies tokens via data attributes and provides tooltips. Nestable;
 * unset props inherit from the parent provider (top-level defaults: light / comfortable / false).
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
  reducedMotion: reducedMotionProp,
  className,
  style,
  ref,
  children,
}: HorizonProviderProps) {
  const parent = useContext(HorizonContext);
  const theme = themeProp ?? parent.theme;
  const density = densityProp ?? parent.density;
  const reducedMotion = reducedMotionProp ?? parent.reducedMotion;
  const value = useMemo(() => ({ theme, density, reducedMotion }), [theme, density, reducedMotion]);
  return (
    <HorizonContext.Provider value={value}>
      <div
        ref={ref}
        className={cn("hz-root bg-hz-canvas", className)}
        style={style}
        data-hz-theme={theme}
        data-hz-density={density}
        data-hz-reduced-motion={reducedMotion ? "true" : undefined}
      >
        <Tooltip.Provider delayDuration={400} skipDelayDuration={200}>
          {children}
        </Tooltip.Provider>
      </div>
    </HorizonContext.Provider>
  );
}
