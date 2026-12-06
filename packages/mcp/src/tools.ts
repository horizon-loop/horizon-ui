/* The MCP tools' behaviour, answered from dist/data.json; create-server.ts registers them with their input schemas,
 * cli.ts reuses the target and report helpers. render takes the local browser, which only the stdio server has. */
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { RUNTIMES, loadData } from "./data";
import type { ComponentData, RuntimeId, TokenData } from "./data";
import { parseMessages } from "./messages";
import type { RenderTarget, RenderTheme, Renderer } from "./render";
import type { A2uiReport } from "./validate";

const text = (body: string, isError = false): CallToolResult => ({ content: [{ type: "text", text: body }], ...(isError ? { isError } : {}) });
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function componentUrl(c: ComponentData): string {
  return `${loadData().siteUrl}docs/components/${c.slug}.md`;
}

/** By name or slug, any case: "PermissionPrompt", "permissionprompt", "permission-prompt". */
export function findComponent(name: string): ComponentData | undefined {
  const key = name.trim().toLowerCase();
  return loadData().components.find((c) => c.name.toLowerCase() === key || c.slug === key);
}

/* Search: each query word scores where it appears (the name most, then summary, prop names, family, description); a
 * word matches by prefix of its stem, so "approval" finds "approve" and "approvals". Components matching more of the
 * query's words rank first. */
const wordsOf = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
/** "PermissionPrompt" → ["permission", "prompt"], "AIActions" → ["ai", "actions"]. */
const nameWords = (name: string) => (name.match(/[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+/g) ?? [name]).map((w) => w.toLowerCase());

function rank(c: ComponentData, terms: string[]): { matched: number; score: number } {
  const name = c.name.toLowerCase();
  const parts = nameWords(c.name);
  const summary = wordsOf(c.summary);
  const props = c.props.flatMap(nameWords);
  const description = wordsOf(c.description);
  const family = wordsOf(c.family);
  let matched = 0;
  let score = 0;
  for (const term of terms) {
    const stem = term.length > 5 ? term.slice(0, -2) : term;
    const hit = (words: string[]) => words.some((w) => w.startsWith(stem));
    const points = (name === term ? 100 : parts.includes(term) ? 40 : name.includes(stem) ? 30 : 0)
      + (hit(summary) ? 15 : 0) + (hit(props) ? 8 : 0) + (hit(family) ? 10 : 0) + (hit(description) ? 5 : 0);
    if (points) matched++;
    score += points;
  }
  return { matched, score };
}

export function searchComponents(query: string, family?: string): CallToolResult {
  const data = loadData();
  let pool = data.components;
  if (family) {
    const f = family.trim().toLowerCase();
    pool = pool.filter((c) => c.family.toLowerCase() === f);
    if (!pool.length) return text(`No family "${family}". Families: ${[...new Set(data.components.map((c) => c.family))].join(", ")}.`, true);
  }
  const terms = wordsOf(query).filter((t) => t.length > 1);
  const ranked = terms.length
    ? pool.map((c) => ({ c, ...rank(c, terms) })).filter((r) => r.score > 0)
      .sort((a, b) => b.matched - a.matched || b.score - a.score || a.c.name.localeCompare(b.c.name))
    : pool.map((c) => ({ c }));
  if (!ranked.length) return text(`No HorizonUI component matches "${query}"${family ? ` in ${family}` : ""}. Try other words, or search without a family.`);
  const shown = terms.length ? ranked.slice(0, 12) : ranked;
  const out = [`${ranked.length} component${ranked.length === 1 ? "" : "s"} match "${query}"${family ? ` in ${family}` : ""}${shown.length < ranked.length ? `; the best ${shown.length}` : ""}:`, ""];
  for (const { c } of shown) out.push(`- **${c.name}** (${c.family}): ${c.summary} ${componentUrl(c)}`);
  out.push("", "Read one with get_component before using it: props, defaults, keyboard and examples.");
  return text(out.join("\n"));
}

const RUNTIME_LABEL: Record<RuntimeId, string> = {
  compose: "Compose (Kotlin, horizon-native)",
  swiftui: "SwiftUI (Swift, horizon-native)",
  gpui: "GPUI (Rust, horizon-gpui)",
};
/** get_install's framework ids for each runtime. */
const RUNTIME_INSTALL: Record<RuntimeId, string> = { compose: "android, kmp or compose", swiftui: "ios or macos", gpui: "gpui" };

export function getComponent(name: string, runtime?: RuntimeId): CallToolResult {
  const c = findComponent(name);
  if (!c) {
    const close = wordsOf(name).length ? loadData().components.map((d) => ({ d, ...rank(d, wordsOf(name)) })).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, 5) : [];
    return text(`No HorizonUI component "${name}".${close.length ? ` Closest: ${close.map((r) => r.d.name).join(", ")}.` : ""} Use search_components to find one.`, true);
  }
  if (!runtime) return text(c.md);
  const native = c.runtimes[runtime];
  const out = [c.md.trimEnd(), "", `## ${RUNTIME_LABEL[runtime]}`, ""];
  if (native) {
    out.push(`Counterpart: ${native.entry}`, "");
    if (native.snippet) out.push(`${native.snippet.file}:`, "", "```" + (native.snippet.file.endsWith(".swift") ? "swift" : native.snippet.language), native.snippet.code, "```", "");
    out.push(`Setup: get_install with framework ${RUNTIME_INSTALL[runtime]}.`);
  } else {
    const has = RUNTIMES.filter((r) => c.runtimes[r]).map((r) => RUNTIME_LABEL[r]);
    out.push(`${c.name} has no ${RUNTIME_LABEL[runtime]} counterpart yet.${has.length ? ` It has: ${has.join(", ")}.` : " It is React only for now."}`);
  }
  return text(out.join("\n") + "\n");
}

export function getInstall(framework: string): CallToolResult {
  const data = loadData();
  const v = data.install.find((i) => i.id === framework.trim().toLowerCase());
  if (!v) {
    const ids = data.install.map((i) => `- \`${i.id}\`: ${i.label}, ${i.platform} (${i.stack})`);
    return text([`No framework "${framework}". Valid ids:`, "", ...ids].join("\n"), true);
  }
  return text(`${v.md}\n\nFull guide, every framework: ${data.siteUrl}install.md\n`);
}

export const TOKEN_CATEGORIES = ["colors", "spacing", "radius", "text", "shadow", "gradient", "font", "motion"] as const;
export type TokenCategory = (typeof TOKEN_CATEGORIES)[number];

const cell = (s: string) => s.replace(/\|/g, "\\|");
const table = (head: string[], rows: string[][]) =>
  [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");

function tokenSection(t: TokenData, category: TokenCategory): string {
  switch (category) {
    case "colors":
      return `## Colors\n\nCSS variable \`--color-hz-<name>\`; Tailwind \`bg-hz-<name>\`, \`text-hz-<name>\`, \`border-hz-<name>\`. Light and dark switch with HorizonProvider's theme.\n\n${
        table(["Name", "Light", "Dark"], t.colors.map((c) => [c.name, c.light, c.dark]))}`;
    case "spacing":
      return `## Spacing (control sizes)\n\nCSS variable \`--spacing-hz-<name>\`; Tailwind \`h-hz-<name>\`, \`w-hz-<name>\`. Compact applies under \`density="compact"\`; small and large apply under HorizonProvider \`scale\` (regular is the default).\n\n${
        table(["Name", "Comfortable", "Compact", "Small", "Small compact", "Large", "Large compact"], Object.entries(t.spacing).map(([k, v]) => [k, v, t.spacingCompact[k] ?? "", t.scale.small.spacing[k] ?? "", t.scale.small.spacingCompact[k] ?? "", t.scale.large.spacing[k] ?? "", t.scale.large.spacingCompact[k] ?? ""]))}`;
    case "radius":
      return `## Radius\n\nCSS variable \`--radius-hz-<name>\`; Tailwind \`rounded-hz-<name>\`. Nested surfaces are concentric: inner radius = outer radius − padding.\n\n${
        table(["Name", "Value"], Object.entries(t.radius))}`;
    case "text":
      return `## Text\n\nCSS variable \`--text-hz-<name>\`; Tailwind \`text-hz-<name>\` (sets the line height too).\n\n${
        table(["Name", "Size", "Line height"], Object.entries(t.text).map(([k, [size, lh]]) => [k, size, lh]))}`;
    case "shadow":
      return `## Shadow\n\nCSS variable \`--hz-shadow-<name>\`; Tailwind \`shadow-hz-<name>\`.\n\n${
        table(["Name", "Light", "Dark"], Object.keys(t.shadow.light).map((k) => [k, t.shadow.light[k], t.shadow.dark[k] ?? ""]))}`;
    case "gradient":
      return `## Gradient\n\nCSS variable \`--hz-gradient-<name>\`.\n\n${table(["Name", "Utility", "Light", "Dark"], t.gradient.map((g) => [g.name, g.utility, g.light, g.dark]))}`;
    case "font":
      return `## Font\n\nCSS variable \`--font-hz-<name>\`; Tailwind \`font-hz-<name>\`.\n\n${table(["Name", "Stack"], Object.entries(t.font))}`;
    case "motion":
      return `## Motion\n\nDurations \`--hz-dur-<name>\`, easings \`--hz-ease-<name>\`.\n\n${
        table(["Name", "Value"], [...Object.entries(t.duration).map(([k, v]) => [`dur-${k}`, v]), ...Object.entries(t.easing).map(([k, v]) => [`ease-${k}`, v])])}`;
  }
}

export function getTokens(category?: string): CallToolResult {
  const t = loadData().tokens;
  if (!category) return text(`# HorizonUI design tokens\n\n${TOKEN_CATEGORIES.map((c) => tokenSection(t, c)).join("\n\n")}\n`);
  const c = TOKEN_CATEGORIES.find((k) => k === category.trim().toLowerCase());
  if (!c) return text(`No token category "${category}". Categories: ${TOKEN_CATEGORIES.join(", ")}.`, true);
  return text(tokenSection(t, c) + "\n");
}

export function formatReport(r: A2uiReport, strict: boolean): string {
  const mode = strict ? "strict" : "relaxed";
  const surfaces = r.surfaces.length ? `surface${r.surfaces.length === 1 ? "" : "s"} ${r.surfaces.join(", ")}` : "no surface";
  if (!r.problems.length) return `ok: ${r.messages} message${r.messages === 1 ? "" : "s"} pass ${mode} validation against the HorizonUI catalog (${surfaces}).`;
  const rejected = new Set(r.problems.map((p) => p.message)).size;
  const total = r.problems.reduce((n, p) => n + (p.omitted ?? 1), 0);
  const out = [`${total} problem${total === 1 ? "" : "s"} in ${rejected} of ${r.messages} messages (${mode} validation):`, ""];
  for (const p of r.problems) {
    const where = [p.kind, p.surfaceId && `surface ${p.surfaceId}`].filter(Boolean).join(", ");
    const what = p.componentId ? `component "${p.componentId}"${p.component ? ` (${p.component})` : ""}` : "";
    const at = [what, p.path && `at ${p.path}`].filter(Boolean).join(" ");
    out.push(`- message ${p.message}${where ? ` (${where})` : ""}: ${at ? `${at}: ` : ""}${p.error}`);
  }
  return out.join("\n");
}

export async function validateA2ui(messages: unknown, strict = true): Promise<CallToolResult> {
  let parsed: unknown[];
  try {
    parsed = parseMessages(messages);
  } catch (e) {
    return text(errorText(e), true);
  }
  // Loaded on first use: the validator bundles the whole renderer (React, HorizonUI), which server startup doesn't need.
  const { validateMessages } = await import("./validate");
  return text(formatReport(validateMessages(parsed, strict), strict));
}

/** A component name (its first story) or A2UI messages (JSON array, envelope or JSONL). */
export function resolveRenderTarget(target: unknown): RenderTarget {
  if (typeof target === "string" && !/^\s*[[{]/.test(target) && !target.trim().includes("\n")) {
    const component = findComponent(target);
    if (!component) throw new Error(`No HorizonUI component "${target.trim()}". Pass a component name (search_components finds one) or A2UI messages.`);
    return { component };
  }
  return { messages: parseMessages(target) };
}

export async function render(renderer: Renderer, target: unknown, theme: RenderTheme, width?: number): Promise<CallToolResult> {
  try {
    const shot = await renderer.shot(resolveRenderTarget(target), theme, width);
    return {
      content: [
        { type: "image", data: shot.png.toString("base64"), mimeType: "image/png" },
        { type: "text", text: `${shot.label}, ${shot.width}×${shot.height} CSS px (PNG at 2×).` },
      ],
    };
  } catch (e) {
    return text(errorText(e), true);
  }
}
