/* dist/data.json: everything the tools answer from, generated at build (scripts/data.ts) from the same sources as the
 * docs site, so the published server works offline and matches the HorizonUI version it ships with. No Node APIs here:
 * the stdio server and the CLI read the file and pass it in, the Worker bundles it. */

export const RUNTIMES = ["compose", "swiftui", "gpui"] as const;
export type RuntimeId = (typeof RUNTIMES)[number];

export interface RuntimeData {
  /** The native counterpart's name, with its source path when known. */
  entry: string;
  /** A usage snippet checked against that library, where the site has one. */
  snippet?: { file: string; language: string; code: string };
}

export interface ComponentData {
  name: string;
  slug: string;
  family: string;
  summary: string;
  /** The JSDoc paragraphs, joined: searched, not shown. */
  description: string;
  props: string[];
  /** The component's Markdown page, as published at /docs/components/<slug>.md. */
  md: string;
  /** Export name of its first story in .design-sync/previews/<Name>.tsx; none renders the zero-prop demo. */
  story?: string;
  /** Fixed preview size for overlays and full screens. */
  viewport?: { width: number; height: number };
  runtimes: Partial<Record<RuntimeId, RuntimeData>>;
}

export interface InstallData {
  id: string;
  label: string;
  platform: string;
  stack: string;
  /** That framework's section of install.md. */
  md: string;
}

export interface TokenData {
  colors: { name: string; cssVar: string; light: string; dark: string }[];
  spacing: Record<string, string>;
  spacingCompact: Record<string, string>;
  /** HorizonProvider `scale` small and large: Tailwind unit, radii, type overrides, tray padding, heights per density. */
  scale: Record<"small" | "large", { unit: string; radius: Record<string, string>; text: Record<string, readonly [string, string]>; spacing: Record<string, string>; spacingCompact: Record<string, string> }>;
  radius: Record<string, string>;
  text: Record<string, readonly [string, string]>;
  shadow: { light: Record<string, string>; dark: Record<string, string> };
  gradient: { name: string; utility: string; light: string; dark: string }[];
  font: Record<string, string>;
  duration: Record<string, string>;
  easing: Record<string, string>;
}

export interface McpData {
  /** @horizonloop/ui version the data was built from. */
  version: string;
  siteUrl: string;
  components: ComponentData[];
  install: InstallData[];
  tokens: TokenData;
  /** a2ui/catalog.json, verbatim. */
  catalog: string;
  a2uiInstructions: string;
  /** docs/index.md: install, provider, styling and the rules every component follows. */
  gettingStarted: string;
}

let current: McpData | undefined;

/** Makes `data` what the tools answer from. */
export function useData(data: McpData): void {
  current = data;
}

export function loadData(): McpData {
  if (!current) throw new Error("No HorizonUI data: useData() was not called.");
  return current;
}
