/* Frosted windows: the IDE windows, their panes and their popups become glass over the page's art, blurred by a CSS
 * backdrop filter (site.css, "Frost"). Andrei's values from zgx's window glass, as the film's frosted copy uses them.
 *
 * On by default at 16 px. `?frost=<px>` sets the blur for one visit (`?frost=0` shows the solid windows), and
 * VITE_FROST=<px> when the site is built or served sets the default (VITE_FROST=0 builds the solid site). A reader who
 * asks for less transparency (prefers-reduced-transparency) keeps the solid windows either way. */

const DEFAULT_BLUR = 16;

function requested(): number {
  const param = new URLSearchParams(location.search).get("frost");
  if (param !== null) return param === "" ? DEFAULT_BLUR : Math.max(0, Number(param) || 0);
  const built = import.meta.env.VITE_FROST as string | undefined;
  return built === undefined || built === "" ? DEFAULT_BLUR : Math.max(0, Number(built) || 0);
}

/** Sets `data-frost` and `--frost-blur` on <html>, so portalled popups see it too, and follows the transparency setting. */
export function applyFrost(): void {
  const blur = requested();
  if (!blur) return;
  const root = document.documentElement;
  const solid = matchMedia("(prefers-reduced-transparency: reduce)");
  const set = () => {
    if (solid.matches) {
      delete root.dataset.frost;
      root.style.removeProperty("--frost-blur");
    } else {
      root.dataset.frost = "";
      root.style.setProperty("--frost-blur", `${blur}px`);
    }
  };
  set();
  solid.addEventListener("change", set);
}
