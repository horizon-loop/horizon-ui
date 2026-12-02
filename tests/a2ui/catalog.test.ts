/* The HorizonUI A2UI catalog (a2ui/catalog.json) and its fixtures: generated from the code, valid against the A2UI 1.0
 * catalog meta-schema, loadable by the A2UI renderer and agent SDK, and covering the agent-facing set. */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import { Catalog } from "@a2ui/web_core";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { validatePayload } from "@a2ui/agent";
import { CATALOG_ID, CATALOG_PATH, GEN_PATH, buildA2uiCatalog, renderCatalogJson, renderGenerated } from "../../scripts/a2ui-catalog";
import { FAMILIES, catalogName } from "../../scripts/a2ui-spec";

const SPEC = "a2ui/spec/v1_0";
const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const catalog = readJson(CATALOG_PATH);
const basic = readJson(join(SPEC, "basic_catalog.json"));
const FIXTURES = readdirSync("a2ui/fixtures").filter((f) => f.endsWith(".json")).sort();

test("a2ui/catalog.json and catalog.gen.ts match the generator (run `npm run a2ui:catalog`)", () => {
  const built = buildA2uiCatalog();
  expect(readFileSync(CATALOG_PATH, "utf8")).toBe(renderCatalogJson(built.catalog));
  expect(readFileSync(GEN_PATH, "utf8")).toBe(renderGenerated(built));
}, 60_000);

test("the catalog validates against the A2UI 1.0 catalog meta-schema", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  ajv.addSchema(readJson(join(SPEC, "common_types.json")));
  const validate = ajv.compile(readJson(join(SPEC, "catalog_definition.json")));
  const ok = validate(catalog);
  expect(validate.errors ?? []).toEqual([]);
  expect(ok).toBe(true);
});

test("the catalog is the HorizonUI catalog, with every basic component and the agent-facing set", () => {
  expect(catalog.catalogId).toBe(CATALOG_ID);
  expect(catalog.protocolVersion).toBe("1.0");
  const names = Object.keys(catalog.components);
  for (const name of Object.keys(basic.components)) expect(names).toContain(name);
  const agentFacing = FAMILIES.flatMap((f) => f.components);
  expect(agentFacing).toHaveLength(58);
  // Nine of the 58 are A2UI basic components drawn and extended by HorizonUI (Stack is Column, Inline is Row, ...).
  const horizon = agentFacing.map(catalogName);
  for (const name of horizon) expect(names).toContain(name);
  expect(names).toHaveLength(67);
  expect(names).toHaveLength(new Set([...Object.keys(basic.components), ...horizon]).size);
  expect(Object.keys(catalog.functions)).toEqual(Object.keys(basic.functions));
});

test("basic components keep their A2UI props, so basic-catalog payloads stay valid", () => {
  interface Schema { enum?: string[]; properties?: Record<string, Schema>; allOf?: Schema[] }
  const props = (def: Schema) => (def.allOf?.find((p) => p.properties) ?? def).properties ?? {};
  for (const [name, def] of Object.entries<Schema>(basic.components)) {
    const ours = props(catalog.components[name]);
    for (const [prop, schema] of Object.entries(props(def))) {
      expect(ours[prop], `${name}.${prop}`).toBeDefined();
      if (schema.enum) expect(ours[prop].enum, `${name}.${prop}`).toEqual(expect.arrayContaining(schema.enum));
    }
  }
});

test("the A2UI runtime loads the catalog and writes it back unchanged", () => {
  const loaded = Catalog.fromJson(catalog);
  expect([...loaded.components.keys()]).toEqual(Object.keys(catalog.components));
  expect(loaded.toJson()).toEqual(catalog);
});

describe.each(FIXTURES)("fixture %s", (file) => {
  const messages = readJson(join("a2ui/fixtures", file));

  test("is an A2UI 1.0 message list for the HorizonUI catalog", () => {
    expect(Array.isArray(messages)).toBe(true);
    for (const m of messages) expect(m.version).toBe("1.0");
    expect(messages[0].createSurface.catalogId).toBe(CATALOG_ID);
  });

  test("validates against the A2UI 1.0 message schema and the catalog", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    ajv.addSchema(readJson(join(SPEC, "common_types.json")));
    // The message schema refers to the catalog as catalog.json next to itself.
    ajv.addSchema({ ...catalog, $id: "https://a2ui.org/specification/v1_0/catalog.json" });
    const validate = ajv.compile(readJson(join(SPEC, "agent_to_renderer.json")));
    for (const m of messages) {
      const ok = validate(m);
      expect(validate.errors ?? [], JSON.stringify(m).slice(0, 120)).toEqual([]);
      expect(ok).toBe(true);
    }
  });

  test("passes the agent SDK's payload validation", () => {
    expect(() => validatePayload([Catalog.fromJson(catalog), basicCatalog], messages)).not.toThrow();
  });
});
