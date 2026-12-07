/* What agents read, generated from the same data as the docs app (scripts/docs-data.ts) so it never drifts:
 *
 *   docs/components/<slug>.md   one page per component: lede, props, keyboard, examples, related, other runtimes
 *   docs/index.md               Getting started: the README from the platforms table to Icons
 *   docs/components.json        every component as data: props, stories, keyboard, runtimes (versioned)
 *   docs/behaviors/<slug>.md    one page per export of @horizonloop/ui/behaviors, from its JSDoc
 *   docs/agent-bridge.md, docs/build-a-component.md  the skill's references, as they ship
 *   llms-full.txt               all of the above plus install.md and the A2UI instructions, in one file
 *
 * The docs app routes with hashes (docs/#/components/x), which a fetch never sends to the server, so these static files
 * are the only way an agent reads the API. site/vite.config.ts emits them at build and serves them in dev;
 * llms.txt (docs-data.ts) links them. */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { slugOf } from "./docs-data";
import type { BehaviorDoc, ComponentDoc, DocsData, PropDoc } from "./docs-data";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = "https://github.com/horizon-loop/horizon-ui";

/** Native counterparts per component (site/src/docs/runtimes.json, written by scripts/scan-runtimes.ts). */
type RuntimeEntry = string | { name: string; path: string };
export type Runtimes = Record<string, Partial<Record<"gpui" | "compose" | "swiftui", RuntimeEntry>>>;
export function readRuntimes(): Runtimes {
  // Our own generated file (scripts/scan-runtimes.ts), read at build: its shape is ours.
  const file: { components: Runtimes } = JSON.parse(readFileSync(join(ROOT, "site/src/docs/runtimes.json"), "utf8"));
  return file.components;
}
const RUNTIME_LABEL = { gpui: "Rust · GPUI (horizon-gpui)", compose: "Kotlin · Compose (horizon-native)", swiftui: "Swift · SwiftUI (horizon-native)" } as const;

export function componentUrl(siteUrl: string, slug: string): string {
  return `${siteUrl}docs/components/${slug}.md`;
}

/** Markdown table cells: pipes escaped, newlines folded. */
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim();

function propRow(p: PropDoc): string {
  const type = p.values?.length ? p.values.map((v) => `"${v}"`).join(" \\| ") : cell(p.type);
  const def = p.demo ? "demo" : p.default ? `\`${cell(p.default)}\`` : "";
  return `| \`${p.name}\`${p.optional ? "" : " (required)"} | \`${type}\` | ${def} | ${cell(p.description)} |`;
}

/** One component's page: everything an agent needs to use it correctly, in reading order. */
export function componentMd(c: ComponentDoc, runtimes: Runtimes, siteUrl: string): string {
  const out = [`# ${c.name}`, "", `${c.family} · \`import { ${c.name} } from "@horizonloop/ui"\``, ""];
  out.push(...c.description.flatMap((p) => [p, ""]));
  if (c.props.length) {
    out.push("## Props", "", "| Prop | Type | Default | Description |", "| --- | --- | --- | --- |", ...c.props.map(propRow), "");
    if (c.props.some((p) => p.demo)) {
      out.push("`demo`: rendered with no data props, the component shows built-in demo content; pass any data prop and the rest renders empty or neutral, never mixed with invented data.", "");
    }
  }
  if (c.inherits.length) out.push(`Also accepts the props of ${c.inherits.map((i) => `\`${i}\``).join(", ")}.`, "");
  if (c.keyboard.length) {
    out.push("## Keyboard", "", "| Keys | Action |", "| --- | --- |");
    for (const k of c.keyboard) out.push(`| ${k.keys.map((combo) => combo.map((key) => `\`${key}\``).join(" + ")).join(", ")} | ${cell(k.action)} |`);
    out.push("");
  }
  if (c.stories.length) {
    out.push("## Examples", "");
    for (const s of c.stories) out.push(`### ${s.title}`, "", "```tsx", s.code.trim(), "```", "");
  }
  const rt = runtimes[c.name] ?? {};
  const natives = (Object.keys(RUNTIME_LABEL) as (keyof typeof RUNTIME_LABEL)[]).filter((k) => rt[k]);
  if (natives.length) {
    out.push("## Other platforms", "");
    for (const k of natives) {
      const e = rt[k]!;
      out.push(`- ${RUNTIME_LABEL[k]}: ${typeof e === "string" ? `\`${e}\`` : `\`${e.name}\` (\`${e.path}\`)`}`);
    }
    out.push("");
  }
  if (c.related.length) out.push("## Related", "", c.related.map((r) => `[${r}](${componentUrl(siteUrl, slugOf(r))})`).join(" · "), "");
  out.push("---", "", `Source: ${REPO}/blob/main/${c.source} · Live: ${siteUrl}docs/#/components/${c.slug}`, "");
  return out.join("\n");
}

/** Getting started for agents: the README from its platforms table to Icons (install, provider, styling, the AI gradient
 * rule, components, the demo rule), so the README stays the one place it is written. */
export function docsIndexMd(siteUrl: string): string {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const from = readme.indexOf("\n## ", readme.indexOf("# HorizonUI"));
  const to = readme.indexOf("\n## Scripts");
  const body = readme.slice(from, to === -1 ? undefined : to).trim();
  return [
    "# HorizonUI: getting started",
    "",
    `Per-component pages: ${siteUrl}docs/components/<name>.md (index: ${siteUrl}llms.txt). Install steps per framework, for agents: ${siteUrl}install.md.`,
    "",
    body,
    "",
  ].join("\n");
}

/** Every component as data, for tools that check code rather than read prose. */
export function componentsManifest(data: DocsData, runtimes: Runtimes, version: string, siteUrl: string) {
  return {
    $comment: "HorizonUI components, generated from the source. Each `doc` is the component's Markdown page.",
    package: "@horizonloop/ui",
    version,
    components: data.components.map((c) => ({
      name: c.name,
      slug: c.slug,
      family: c.family,
      summary: c.summary,
      doc: componentUrl(siteUrl, c.slug),
      source: `${REPO}/blob/main/${c.source}`,
      props: c.props.map((p) => ({
        name: p.name, type: p.type, optional: p.optional,
        ...(p.default ? { default: p.default } : {}), ...(p.demo ? { demo: true } : {}), ...(p.values ? { values: p.values } : {}),
        description: p.description,
      })),
      inherits: c.inherits,
      keyboard: c.keyboard,
      stories: c.stories.map((s) => ({ id: s.id, title: s.title })),
      related: c.related,
      runtimes: Object.keys(runtimes[c.name] ?? {}),
    })),
  };
}

/** The agent bridge guide (@horizonloop/ui/agent), from the skill's reference, at docs/agent-bridge.md. */
export function agentBridgeMd(): string {
  return readFileSync(join(ROOT, "plugins/horizonui/skills/horizonui/references/agent-bridge.md"), "utf8");
}

/** Building a component from @horizonloop/ui/behaviors, from the skill's reference, at docs/build-a-component.md. */
export function buildComponentMd(): string {
  return readFileSync(join(ROOT, "plugins/horizonui/skills/horizonui/references/build-a-component.md"), "utf8");
}

const BEHAVIOR_KIND = { hook: "Hook", function: "Function", constant: "Constant", type: "Type" } as const;

/** One behaviors page: what it does (its JSDoc), its declaration, and a type's fields. */
export function behaviorMd(b: BehaviorDoc, siteUrl: string): string {
  const lines = [
    `# ${b.name}`,
    "",
    `${BEHAVIOR_KIND[b.kind]} in \`@horizonloop/ui/behaviors\` · source: ${REPO}/blob/main/${b.source}`,
    "",
    `\`\`\`ts\nimport ${b.kind === "type" ? "type " : ""}{ ${b.name} } from "@horizonloop/ui/behaviors";\n\`\`\``,
    "",
    ...b.description.flatMap((p) => [p, ""]),
  ];
  if (b.kind !== "type") lines.push("```ts", b.signature, "```", "");
  if (b.fields?.length) {
    lines.push("## Fields", "", "| Field | Type | Description |", "| --- | --- | --- |");
    for (const f of b.fields) lines.push(`| \`${f.name}${f.optional ? "?" : ""}\` | \`${f.type.replace(/\|/g, "\\|")}\` | ${f.doc.replace(/\|/g, "\\|")} |`);
    lines.push("");
  }
  lines.push(`Building a component with it: ${siteUrl}docs/build-a-component.md`, "");
  return lines.join("\n");
}

/** Everything in one file, for agents that load docs whole: getting started, install, every component, A2UI. */

export function llmsFull(data: DocsData, runtimes: Runtimes, siteUrl: string, installGuide: string): string {
  const a2ui = readFileSync(join(ROOT, "a2ui/instructions.md"), "utf8");
  return [
    docsIndexMd(siteUrl),
    installGuide,
    "# Components",
    "",
    ...data.components.map((c) => componentMd(c, runtimes, siteUrl).replace(/^# /, "## ").replace(/\n## /g, "\n### ").replace(/\n### (?!Props|Keyboard|Examples|Other|Related)/g, "\n#### ")),
    "# A2UI: generative UI with HorizonUI",
    "",
    `Catalog: ${siteUrl}a2ui/v1/catalog.json · Live: ${siteUrl}a2ui/`,
    "",
    a2ui.trim(),
    "",
    agentBridgeMd().trim(),
    "",
    buildComponentMd().trim(),
    "",
    "# Behaviors: @horizonloop/ui/behaviors",
    "",
    ...data.behaviors.map((b) => behaviorMd(b, siteUrl).replace(/^# /, "## ").replace(/\n## /g, "\n### ")),
  ].join("\n");
}
