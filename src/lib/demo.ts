/* Demo data rule: a component shows its demo content only when it is rendered with no content props at all.
 * Passing any data or content prop (even `cost={undefined}`) turns the demo off, so real data is never mixed with
 * invented data and a missing value renders empty or neutral. Inert props (class, ref, style, id, aria-*, data-*,
 * event handlers) and pure presentation or state props do not count: `<Button variant="accent" />` still previews. */

const INERT = /^(className|ref|style|key|id|aria-.+|data-.+|on[A-Z].*)$/;
const PRESENTATION = new Set([
  "size", "variant", "tone", "density", "state", "orientation", "side", "align", "shape", "elevation", "padding", "radius",
  "dense", "compact", "floating", "fill", "disabled", "loading", "fullWidth",
  "assistantName", "validation", "selected", "pressed", "defaultPressed", "checked", "defaultChecked", "open", "defaultOpen",
]);

/** True when `props` carries no data or content (see the rule above). `ignore` names extra presentation props for one component. */
export function isDemo(props: object, ignore: readonly string[] = []): boolean {
  for (const k of Object.keys(props)) {
    if (INERT.test(k) || PRESENTATION.has(k) || ignore.includes(k)) continue;
    return false;
  }
  return true;
}
