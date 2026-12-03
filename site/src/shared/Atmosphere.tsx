import type { Theme } from "@horizonloop/ui";
import { Starfield } from "./Starfield";

/** The grain over the aurora: fractal noise as an inline SVG, tiled. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`;

/** The planet's edge under a hero's window (home's IDE, /a2ui/'s live stage): the haze of its air, a sunrise behind
 * the crest and the disc with its lit limb. Place it first inside the window's `position: relative` wrapper; the
 * Atmosphere's motes rise off its arc. */
export function Horizon() {
  return (
    <div className="horizon" aria-hidden="true">
      <div className="haze" />
      <div className="sunrise" />
      <div className="planet" />
    </div>
  );
}

/** The hero background of the home page and /a2ui/: a drifting aurora in the AI hues, a dot grid under the headline,
 * stars and motes, and grain, over the Horizon under the page's hero window. Motes rise off the arc of the element
 * `horizon` selects (the planet). Place it first in a `position: relative` page. */
export function Atmosphere({ theme, horizon }: { theme: Theme; horizon: string }) {
  return (
    <div className="atmo" aria-hidden="true">
      <div className="sky" />
      <div className="dots" />
      <Starfield theme={theme} horizon={horizon} />
      <div className="grain" style={{ backgroundImage: GRAIN }} />
    </div>
  );
}
