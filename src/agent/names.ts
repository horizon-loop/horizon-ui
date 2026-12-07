/* What a component is called on the page: its accessible name, the row it sits on, the labelled regions around it, and
 * whether a person can see it. */

/** Lower case, no accents, single spaces: how names compare ("Région" finds "region", "Straße" finds "strasse"). */
export function norm(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").toLowerCase().replace(/\s+/g, " ").trim();
}

export function words(text: string): string[] {
  return norm(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Every word of `name` is a whole word of `text`. */
export function hasWords(text: string | undefined, name: string[]): boolean {
  if (!text || !name.length) return false;
  const have = new Set(words(text));
  return name.every((w) => have.has(w));
}

const INLINE: Record<string, true> = { B: true, STRONG: true, I: true, EM: true, U: true, S: true, MARK: true, SMALL: true, SUB: true, SUP: true, ABBR: true, CODE: true, KBD: true };

/** Visible text of an element, without `data-agent-secret` regions, hidden parts or form values. */
export function textOf(el: Element, limit = Infinity): string {
  let out = "";
  const walk = (node: Node) => {
    if (out.length > limit) return;
    if (node.nodeType === 3) {
      out += node.textContent;
      return;
    }
    if (node.nodeType !== 1) return;
    const e = node as Element;
    if (e.hasAttribute("data-agent-secret") || e.getAttribute("aria-hidden") === "true" || e.hasAttribute("hidden") || e.tagName === "SCRIPT" || e.tagName === "STYLE") return;
    // Elements are separate words (a name and a role in sibling spans), except inline text formatting.
    const apart = !INLINE[e.tagName];
    if (apart) out += " ";
    for (const child of e.childNodes) walk(child);
    if (apart) out += " ";
  };
  walk(el);
  const text = out.replace(/\s+/g, " ").trim();
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}

const byIds = (el: Element, attr: string) =>
  (el.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean).map((id) => el.ownerDocument.getElementById(id)).filter((e): e is HTMLElement => !!e);

/** The accessible name, as far as the bridge needs it: aria-labelledby, aria-label, a `<label>`, then the element's text. */
export function accessibleName(el: Element): string | undefined {
  const labelledBy = byIds(el, "aria-labelledby").map((e) => textOf(e)).join(" ").trim();
  if (labelledBy) return labelledBy;
  const aria = el.getAttribute("aria-label")?.trim();
  if (aria) return aria;
  const labels = (el as HTMLInputElement).labels;
  if (labels?.length) {
    const text = [...labels].map((l) => textOf(l)).join(" ").trim();
    if (text) return text;
  }
  const wrapping = el.closest("label");
  if (wrapping) {
    const text = textOf(wrapping);
    if (text) return text;
  }
  const role = el.getAttribute("role");
  if (el.tagName === "BUTTON" || el.tagName === "A" || role === "button" || role === "tab" || role === "menuitem" || role === "option") {
    const text = textOf(el);
    if (text) return text;
  }
  return el.getAttribute("title")?.trim() || undefined;
}

const ROW = 'li, tr, [role="row"], [role="listitem"]';

/** Text of the row an element sits on (the name beside a row's menu), up to `limit` characters. */
export function rowOf(el: Element, limit = 200): string | undefined {
  const row = el.closest(ROW);
  if (!row) return undefined;
  return textOf(row, limit) || undefined;
}

/** The labelled regions around an element, outermost first: tab panels, open sections, fieldsets, dialogs, named groups. */
export function sectionOf(el: Element): string[] {
  const path: string[] = [];
  for (let e = el.parentElement; e; e = e.parentElement) {
    const role = e.getAttribute("role");
    let name: string | undefined;
    if (role === "tabpanel" || role === "region" || role === "dialog" || role === "alertdialog" || ((role === "group" || e.tagName === "SECTION") && (e.hasAttribute("aria-label") || e.hasAttribute("aria-labelledby")))) {
      name = accessibleName(e);
    } else if (e.tagName === "FIELDSET") {
      const legend = e.querySelector(":scope > legend");
      name = legend ? textOf(legend) : accessibleName(e);
    }
    if (name) path.unshift(name);
  }
  return path;
}

/** A person can see it: mounted, not hidden, not inert, not aria-hidden (a modal hides what it covers this way). */
export function isShown(el: Element): boolean {
  if (!el.isConnected) return false;
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const check = (el as Element & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
  return check ? check.call(el, { visibilityProperty: true }) : true;
}

/** Inside `data-agent-hidden`: left out of everything the bridge reports. */
export const isAgentHidden = (el: Element) => !!el.closest("[data-agent-hidden]");
