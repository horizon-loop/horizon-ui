/* The HorizonUI A2UI catalog this kit is generated from. The build inlines the JSON, so the published kit needs no file
 * access and always describes the catalog of the @horizonloop/a2ui version it was released with. */
import catalogJson from "@horizonloop/a2ui/catalog.json" with { type: "json" };

/** A JSON Schema node. */
export type Schema = { [keyword: string]: unknown };

export interface CatalogDocument {
  catalogId: string;
  title: string;
  description: string;
  instructions: string;
  protocolVersion: string;
  components: Record<string, Schema>;
  functions: Record<string, Schema>;
  $defs: Record<string, Schema>;
}

/** The HorizonUI A2UI 1.0 catalog (a2ui/catalog.json). */
export const catalog: CatalogDocument = catalogJson;

/** The catalog id agents put in `createSurface.catalogId`. */
export const catalogId: string = catalog.catalogId;

/** Every component name in the catalog, in catalog order. */
export const componentNames: readonly string[] = Object.keys(catalog.components);

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `components`, checked against the catalog and deduplicated; every component when omitted. */
export function pickComponents(components?: readonly string[]): string[] {
  if (!components) return [...componentNames];
  const unknown = components.filter((name) => !(name in catalog.components));
  if (unknown.length) throw new Error(`Not in the HorizonUI catalog: ${unknown.join(", ")}`);
  return [...new Set(components)];
}
