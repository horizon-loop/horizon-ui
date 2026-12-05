/* The agent skill's component reference (plugins/horizonui/skills/horizonui-a2ui/references/components.md) is generated from the catalog,
 * so it can't drift from it: `npx vitest run tests/a2ui/skill.test.ts -u` rewrites it after the catalog changes. */
import { readFileSync } from "node:fs";
import { COMPONENT_META, FAMILIES } from "../../packages/a2ui/src/catalog.gen";

const SKILL = "plugins/horizonui/skills/horizonui-a2ui";
interface ComponentSchema {
  $ref?: string;
  description?: string;
  properties?: Record<string, unknown>;
  required?: string[];
  allOf?: ComponentSchema[];
}
const catalog = JSON.parse(readFileSync("a2ui/catalog.json", "utf8")) as { catalogId: string; components: Record<string, ComponentSchema> };
const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

/** The A2UI basic components carry no description in the catalog (the A2UI spec gives them none); these say when to use them. */
const BASIC_USE: Record<string, string> = {
  Text: "Text with simple Markdown (bold, italics, headings). Use for headings, labels and short prose; use Markdown for longer prose.",
  Image: "An image from a URL. Use for a screenshot, a chart image, an avatar or a header picture (`variant`).",
  Icon: "A basic-catalog icon by name, or an SVG path. HorizonUI components take HorizonUI icon names in their own icon props instead.",
  Video: "A video player for a URL.",
  AudioPlayer: "An audio player for a URL.",
  List: "A scrolling list of children, vertical or horizontal. Use with a template to repeat one component per item of a data list.",
  Modal: "A dialog its trigger component opens. Use for detail the user asks for, not for the main answer.",
  DateTimeInput: "A date and/or time input bound to the data model, in RFC 3339 values.",
};

/** A component's props and required props, its own and the ones it takes from `allOf` (`@checks` from Checkable). */
function propsOf(schema: ComponentSchema): { names: string[]; required: Set<string> } {
  const parts = [schema, ...(schema.allOf ?? [])];
  const names = parts.flatMap((p) => (p.$ref?.endsWith("/Checkable") ? ["@checks"] : Object.keys(p.properties ?? {})));
  return { names: [...new Set(names)], required: new Set(parts.flatMap((p) => p.required ?? [])) };
}

function componentsReference(): string {
  const lines = [
    "# HorizonUI A2UI components",
    "",
    `Every component of the HorizonUI catalog (\`${catalog.catalogId}\`), by family, with when to use it and its props.`,
    "Generated from the catalog; the full JSON Schema of each prop is in the catalog itself.",
    "",
    "- `*` marks a required prop.",
    "- `⇄` marks a two-way prop: the renderer writes the user's value to its bound path, so bind it with `{\"@path\": ...}`.",
    "- `id` and `component` are on every component, and `weight` (its share of a Row or Column) on most; they are left out below.",
    "",
  ];
  for (const { family, components } of FAMILIES) {
    lines.push(`## ${family}`, "", "| Component | Use it for | Props |", "|---|---|---|");
    for (const name of components) {
      const schema = catalog.components[name];
      const { names, required } = propsOf(schema);
      const bound = new Set<string>(COMPONENT_META[name].bound);
      const props = names
        .filter((p) => p !== "component" && p !== "weight")
        .map((p) => `\`${p}\`${required.has(p) ? "*" : ""}${bound.has(p) ? " ⇄" : ""}`);
      lines.push(`| ${name} | ${cell(schema.description ?? BASIC_USE[name] ?? "")} | ${props.join(", ")} |`);
    }
    lines.push("");
  }
  lines.push(
    "## Item actions",
    "",
    "Actions on one item of a list carry the item in the action's `metadata.extensions.horizonui`, next to the `context`",
    "the action declares:",
    "",
    "| Component | Action | `metadata.extensions.horizonui` |",
    "|---|---|---|",
  );
  for (const [name, meta] of Object.entries(COMPONENT_META)) {
    for (const [action, args] of Object.entries(meta.actions)) {
      if (args.length) lines.push(`| ${name} | \`${action}\` | ${args.map((a) => `\`${a}\``).join(", ")} |`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

test("the skill's component reference matches the catalog", async () => {
  await expect(componentsReference()).toMatchFileSnapshot(`../../${SKILL}/references/components.md`);
});

test("the skill names every family, links its references and the catalog", () => {
  const skill = readFileSync(`${SKILL}/SKILL.md`, "utf8");
  expect(skill).toMatch(/^---\nname: horizonui-a2ui\ndescription: .+\n---\n/);
  expect(skill).toContain(catalog.catalogId);
  for (const ref of ["references/components.md", "references/messages.md", "references/renderers.md"]) {
    expect(skill).toContain(ref);
    expect(readFileSync(`${SKILL}/${ref}`, "utf8").length).toBeGreaterThan(200);
  }
});
