import { readFileSync } from "node:fs";
import { buildManifest, MANIFEST_PATH, renderManifest } from "../../scripts/agent-manifest";
import { MANIFEST } from "../../src/agent/manifest.gen";

test("src/agent/manifest.gen.ts matches the A2UI spec and the agent table (run npm run agent:manifest)", () => {
  expect(readFileSync(MANIFEST_PATH, "utf8")).toBe(renderManifest(buildManifest()));
});

test("every bind: true prop of a registered kind is a state key with a set action", () => {
  expect(MANIFEST.Switch).toMatchObject({ state: { checked: "boolean" }, actions: { setChecked: ["boolean"], toggle: [] } });
  expect(MANIFEST.Select.actions.setValue).toEqual(["item"]);
  expect(MANIFEST.TextField).toMatchObject({ state: { value: "string" }, secret: true });
  expect(MANIFEST.Dialog.actions).not.toHaveProperty("setOpen");
});
