import { buildDocsData, llmsTxt } from "../../scripts/docs-data";
import { behaviorMd, componentMd, readRuntimes } from "../../scripts/agent-docs";
import * as behaviors from "../../src/behaviors";
import { CATALOG, familySlug } from "../../site/src/shared/catalog";
import { SNIPPETS } from "../../site/src/shared/snippets";
import runtimes from "../../site/src/docs/runtimes.json";

/* The docs app renders one page per catalog component from scripts/docs-data.ts. A component the generator cannot read
 * (no JSDoc, no props type, no stories) would ship an empty page, so the build data must cover the whole catalog. */
const data = buildDocsData();
const names = CATALOG.flatMap((g) => g.components);

test("every catalog component has a docs entry with a description, props and stories", () => {
  expect(data.components.map((c) => c.name)).toEqual(names);
  for (const c of data.components) {
    expect(c.description.length, `${c.name}: JSDoc description`).toBeGreaterThan(0);
    expect(c.props.length, `${c.name}: props`).toBeGreaterThan(0);
    expect(c.stories.length, `${c.name}: stories in .design-sync/previews`).toBeGreaterThan(0);
    for (const p of c.props) expect(p.type, `${c.name}.${p.name}: type`).not.toBe("");
  }
});

test("component and family slugs are unique and never collide", () => {
  const slugs = data.components.map((c) => c.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  for (const g of CATALOG) expect(slugs, g.group).not.toContain(familySlug(g.group));
});

test("keyboard rows only come from documented keys", () => {
  for (const c of data.components) for (const k of c.keyboard) expect(k.keys.length, `${c.name}: ${k.action}`).toBeGreaterThan(0);
  expect(data.components.find((c) => c.name === "Toolbar")!.keyboard.map((k) => k.action)).toEqual(["Arrow keys move between its keys."]);
  expect(data.components.find((c) => c.name === "Badge")!.keyboard).toEqual([]);
});

test("runtime map and snippets only name catalog components", () => {
  for (const name of Object.keys(runtimes.components)) expect(names, name).toContain(name);
  for (const name of Object.keys(SNIPPETS)) expect(names, name).toContain(name);
});

test("llms.txt links every component's Markdown page", () => {
  const txt = llmsTxt(data, "https://example.test/");
  for (const c of data.components) expect(txt).toContain(`[${c.name}](https://example.test/docs/components/${c.slug}.md)`);
});

test("every component's Markdown page carries its props and examples", () => {
  const natives = readRuntimes();
  for (const c of data.components) {
    const md = componentMd(c, natives, "https://example.test/");
    expect(md.startsWith(`# ${c.name}\n`), c.name).toBe(true);
    for (const p of c.props) expect(md, `${c.name}.${p.name}`).toContain(`\`${p.name}\``);
    if (c.stories.length) expect(md, c.name).toContain("## Examples");
  }
});

test("every export of @horizonloop/ui/behaviors has a page from its JSDoc, linked from llms.txt", () => {
  const values = Object.keys(behaviors).sort();
  expect(data.behaviors.filter((b) => b.kind !== "type").map((b) => b.name).sort()).toEqual(values);
  expect(data.behaviors.filter((b) => b.kind === "type").map((b) => b.name).sort()).toEqual(["AgentItem", "AgentNodeSpec", "GlideOptions", "ListNavOptions", "RovingOptions"]);
  const txt = llmsTxt(data, "https://example.test/");
  for (const b of data.behaviors) {
    expect(b.description.length, b.name).toBeGreaterThan(0);
    expect(txt).toContain(`[${b.name}](https://example.test/docs/behaviors/${b.slug}.md)`);
    const md = behaviorMd(b, "https://example.test/");
    expect(md.startsWith(`# ${b.name}\n`), b.name).toBe(true);
    for (const f of b.fields ?? []) expect(md, `${b.name}.${f.name}`).toContain(`\`${f.name}`);
  }
  expect(data.behaviors.find((b) => b.name === "useListNav")!.signature).toMatch(/^function useListNav\(\{/);
});
