/* Builds dist/data.json (src/data.ts) from the sources the docs site publishes: scripts/docs-data.ts for the components,
 * scripts/agent-docs.ts for their Markdown pages and getting started, install.md for the install steps, src/tokens for
 * the tokens and a2ui/ for the catalog. build.mjs runs it through tsx. */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocsData } from "../../../scripts/docs-data";
import { componentMd, docsIndexMd, readRuntimes } from "../../../scripts/agent-docs";
import { renderTokensJson } from "../../../scripts/build-tokens";
import { installMd } from "../../../site/src/shared/agent-install";
import { INSTALL_GUIDES, SNIPPETS } from "../../../site/src/shared/snippets";
import { tokens } from "../../../src/tokens/tokens";
import { RUNTIMES } from "../src/data";
import type { ComponentData, InstallData, McpData, RuntimeData } from "../src/data";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SITE_URL = "https://horizonui.dev/";
/** SNIPPETS names SwiftUI "swift". */
const SNIPPET_ID = { compose: "compose", swiftui: "swift", gpui: "gpui" } as const;

export function buildMcpData(): McpData {
  const docs = buildDocsData();
  const runtimes = readRuntimes();
  const pkg: { version: string } = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));

  const components = docs.components.map((c): ComponentData => {
    const native: ComponentData["runtimes"] = {};
    for (const k of RUNTIMES) {
      const e = runtimes[c.name]?.[k];
      if (!e) continue;
      const entry: RuntimeData = { entry: typeof e === "string" ? `\`${e}\`` : `\`${e.name}\` (\`${e.path}\`)` };
      const s = SNIPPETS[c.name]?.runtimes.find((r) => r.id === SNIPPET_ID[k]);
      if (s) entry.snippet = { file: s.file, language: s.language, code: s.code };
      native[k] = entry;
    }
    return {
      name: c.name, slug: c.slug, family: c.family, summary: c.summary, description: c.description.join("\n\n"),
      props: c.props.map((p) => p.name), md: componentMd(c, runtimes, SITE_URL), story: c.stories[0]?.id,
      ...(c.viewport ? { viewport: c.viewport } : {}), runtimes: native,
    };
  });

  // Each framework's section of install.md (headed "## <platform>: <framework>"), so get_install says exactly what the
  // published guide says.
  const guide = installMd(SITE_URL);
  const install: InstallData[] = INSTALL_GUIDES.flatMap((g) => g.variants.map((v) => {
    const heading = `## ${g.label}: ${v.label}\n`;
    const from = guide.indexOf(heading);
    if (from === -1) throw new Error(`mcp data: install.md has no section "${heading.trim()}"`);
    const to = guide.indexOf("\n## ", from + heading.length);
    return { id: v.id, label: v.label, platform: g.label, stack: v.stack, md: guide.slice(from, to === -1 ? undefined : to).trim() };
  }));

  const json = renderTokensJson(tokens);
  const gradientLight: Record<string, string> = tokens.gradient.light;
  const gradientDark: Record<string, string> = tokens.gradient.dark;
  return {
    version: pkg.version,
    siteUrl: SITE_URL,
    components,
    install,
    tokens: {
      colors: json.colors,
      spacing: tokens.spacing,
      spacingCompact: tokens.spacingCompact,
      scale: tokens.scale,
      radius: tokens.radius,
      text: tokens.text,
      shadow: tokens.shadow,
      gradient: json.gradients.map((g) => ({ ...g, light: gradientLight[g.name], dark: gradientDark[g.name] })),
      font: tokens.font,
      duration: tokens.duration,
      easing: tokens.easing,
    },
    catalog: readFileSync(resolve(ROOT, "a2ui/catalog.json"), "utf8"),
    a2uiInstructions: readFileSync(resolve(ROOT, "a2ui/instructions.md"), "utf8"),
    gettingStarted: docsIndexMd(SITE_URL),
  };
}
