/* Checks the scripted agent's scenarios (site/src/a2ui/live/scenarios.ts): each one's messages, then every live tick's
 * data-model updates, go through a strict @horizonloop/a2ui processor; any rejection fails the run. Prints how often each
 * catalog component is used and which are not. Usage: npx tsx scripts/a2ui-scenarios-check.ts */
import { readFileSync } from "node:fs";
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { createHorizonProcessor } from "../packages/a2ui/src/index";
import { DEFAULT_TIMING, scenarioMessages } from "../site/src/a2ui/live/agent";
import { KINDS, SCENARIOS } from "../site/src/a2ui/live/scenarios";

const catalog = JSON.parse(readFileSync(new URL("../a2ui/catalog.json", import.meta.url), "utf8")) as { components: Record<string, unknown> };
const failures: string[] = [];
const usage = new Map<string, number>(Object.keys(catalog.components).map((name) => [name, 0]));
const ids = new Set<string>();

for (const s of SCENARIOS) {
  if (ids.has(s.id)) failures.push(`${s.id}: duplicate id`);
  ids.add(s.id);
  const root = s.components.find((c) => c.id === "root");
  const kids = (root?.children ?? []) as string[];
  if (root?.component !== "Column" || !Array.isArray(root.children)) failures.push(`${s.id}: root must be a Column with a list of children`);
  else if (kids.length < 2 || kids.length > 6) failures.push(`${s.id}: root has ${kids.length} children; want 2-6`);
  for (const c of s.components) {
    if (!usage.has(c.component)) failures.push(`${s.id}: ${c.id} is a ${c.component}, which is not in the catalog`);
    else usage.set(c.component, usage.get(c.component)! + 1);
  }
  const surfaceId = `${s.id}-check`;
  const messages = scenarioMessages(s, surfaceId);
  const ticks = Array.from({ length: DEFAULT_TIMING.liveTicks }, (_, tick) => s.live?.(tick) ?? []);
  for (const patches of ticks) {
    for (const p of patches) messages.push({ version: "1.0", updateDataModel: { surfaceId, path: p.path, value: p.value } });
  }
  const processor = createHorizonProcessor(undefined, { validationConfig: STRICT_VALIDATION });
  messages.forEach((m, i) => {
    try {
      processor.processMessages([m] as ProcessableMessagePayload);
    } catch (e) {
      failures.push(`${s.id}: message ${i + 1} (${Object.keys(m as object).find((k) => k !== "version")}): ${e instanceof Error ? e.message : String(e)}`);
    }
  });
  // Strict validation checks literal props only. Check bound ones too: put the data each binding points at into the
  // props, at the start and after every live tick, and validate those components as literals.
  const data: Record<string, unknown> = structuredClone(s.data ?? {});
  [[], ...ticks].forEach((patches, tick) => {
    for (const p of patches) setPointer(data, p.path, structuredClone(p.value));
    const literal = s.components.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => {
      const path = v && typeof v === "object" && "@path" in v && typeof v["@path"] === "string" ? v["@path"] : undefined;
      const value = path?.startsWith("/") ? getPointer(data, path) : undefined;
      return [k, value === undefined ? v : value];
    })));
    try {
      createHorizonProcessor(undefined, { validationConfig: STRICT_VALIDATION }).processMessages([
        { version: "1.0", createSurface: { surfaceId, catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } },
        { version: "1.0", updateComponents: { surfaceId, components: literal } },
      ] as ProcessableMessagePayload);
    } catch (e) {
      failures.push(`${s.id}: bound data ${tick ? `after tick ${tick - 1}` : "at start"}: ${e instanceof Error ? e.message : String(e)}`);
    }
  });
  console.log(`${failures.some((f) => f.startsWith(`${s.id}:`)) ? "✗" : "✓"} ${s.id.padEnd(24)} ${s.kind.padEnd(12)} ${messages.length} messages${s.live ? ", live" : ""}`);
}

const used = [...usage].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
const unused = [...usage].filter(([, n]) => n === 0).map(([name]) => name);
console.log(`\n${SCENARIOS.length} scenarios, ${KINDS.length} kinds: ${KINDS.join(", ")}`);
console.log(`${used.length} of ${usage.size} components used: ${used.map(([name, n]) => `${name} ${n}`).join(", ")}`);
console.log(`Unused: ${unused.join(", ") || "none"}`);
if (failures.length) {
  console.error(`\n✗ ${failures.length} problem(s):\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("\n✓ every scenario passes strict validation");

function getPointer(root: unknown, pointer: string): unknown {
  return pointer.split("/").slice(1).reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), root);
}

function setPointer(root: Record<string, unknown>, pointer: string, value: unknown): void {
  const keys = pointer.split("/").slice(1);
  const last = keys.pop()!;
  const parent = keys.reduce<Record<string, unknown>>((node, key) => (node[key] ??= {}) as Record<string, unknown>, root);
  parent[last] = value;
}
