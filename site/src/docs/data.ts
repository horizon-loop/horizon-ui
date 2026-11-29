import data from "virtual:hz-docs";
import type { ComponentDoc } from "../../../scripts/docs-data";
import { CATALOG, familySlug } from "../shared/catalog";
import runtimes from "./runtimes.json";

export type { ComponentDoc, KeyRow, PropDoc, StoryDoc } from "../../../scripts/docs-data";

export const DOCS: ComponentDoc[] = data.components;
export const BY_SLUG = new Map(DOCS.map((d) => [d.slug, d]));
export const BY_NAME = new Map(DOCS.map((d) => [d.name, d]));

export interface Family { group: string; slug: string; blurb: string; docs: ComponentDoc[] }
export const FAMILIES: Family[] = CATALOG.map((g) => ({
  group: g.group,
  slug: familySlug(g.group),
  blurb: g.blurb,
  docs: g.components.map((n) => BY_NAME.get(n)!),
}));
export const familyOf = (doc: ComponentDoc) => FAMILIES.find((f) => f.group === doc.family)!;

export interface NativeRef { name: string; path: string }
export interface Natives { gpui?: NativeRef; compose?: NativeRef; swiftui?: NativeRef }
/** Where a component also exists in horizon-gpui and Horizon Mobile (site/src/docs/runtimes.json, scripts/scan-runtimes.ts). */
export function nativesOf(name: string): Natives {
  const r = (runtimes.components as Record<string, { gpui?: string; compose?: NativeRef; swiftui?: NativeRef }>)[name];
  if (!r) return {};
  return { gpui: r.gpui ? { name, path: r.gpui } : undefined, compose: r.compose, swiftui: r.swiftui };
}

export const REPOS = {
  react: "https://github.com/horizon-loop/horizon-ui/blob/HEAD/",
  gpui: "https://github.com/horizon-loop/horizon-gpui/blob/HEAD/",
  mobile: "https://github.com/horizon-loop/horizon-native/blob/HEAD/",
} as const;

/** The Getting started page's sections, in order (also the sidebar's first group and the ⌘K palette's Docs results). */
export const START_SECTIONS = [
  { id: "introduction", label: "Introduction" },
  { id: "installation", label: "Installation" },
  { id: "provider", label: "Provider" },
  { id: "theming", label: "Theming" },
  { id: "density", label: "Density" },
  { id: "demo-rule", label: "The demo rule" },
  { id: "materials", label: "Soft depth 1.1" },
] as const;
