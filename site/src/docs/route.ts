import { useSyncExternalStore } from "react";
import { BY_SLUG, FAMILIES, START_SECTIONS } from "./data";
import type { ComponentDoc } from "./data";
import { GUIDE_IDS, type GuideId } from "./GuidePage";

/* Hash routes, so every page is one static docs/index.html and deep links survive any host (GitHub Pages included):
 *   #/                         Getting started        #/theming          a section of it
 *   #/components               every family           #/components/data  one family on that page
 *   #/components/toolbar       a component            #/components/toolbar/props  a section of its page
 *   #/agent-bridge             a guide (GuidePage.tsx: agent-bridge, build-a-component) */
export type Route =
  | { kind: "start"; section?: string }
  | { kind: "index"; family?: string }
  | { kind: "guide"; guide: GuideId }
  | { kind: "component"; doc: ComponentDoc; section?: string }
  | { kind: "missing"; path: string };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, "").replace(/\/$/, "");
  const [head, slug, section] = path.split("/");
  if (!head) return { kind: "start" };
  if (GUIDE_IDS.includes(head as GuideId) && !slug) return { kind: "guide", guide: head as GuideId };
  if (head !== "components") {
    return START_SECTIONS.some((s) => s.id === head) && !slug ? { kind: "start", section: head } : { kind: "missing", path };
  }
  if (!slug) return { kind: "index" };
  if (FAMILIES.some((f) => f.slug === slug) && !section) return { kind: "index", family: slug };
  const doc = BY_SLUG.get(slug);
  return doc ? { kind: "component", doc, ...(section ? { section } : {}) } : { kind: "missing", path };
}

export const href = {
  start: (section?: string) => (section ? `#/${section}` : "#/"),
  guide: (id: GuideId) => `#/${id}`,
  index: (family?: string) => (family ? `#/components/${family}` : "#/components"),
  component: (slug: string, section?: string) => `#/components/${slug}${section ? `/${section}` : ""}`,
};

const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};

/** The current hash; the page re-renders when it changes. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}
