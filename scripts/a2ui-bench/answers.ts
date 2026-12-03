/* A scripted scenario as the answer a model is asked for: createSurface, the data model, then every component in one
 * updateComponents. The dry run scores these, and the schema check validates them. */
import type { Scenario } from "../../site/src/a2ui/live/scenario";
import { catalogId } from "../../packages/a2ui-agent/src/index";

export function answerMessages(s: Scenario, surfaceId: string): unknown[] {
  return [
    { version: "1.0", createSurface: { surfaceId, catalogId } },
    ...(s.data ? [{ version: "1.0", updateDataModel: { surfaceId, path: "/", value: s.data } }] : []),
    { version: "1.0", updateComponents: { surfaceId, components: s.components } },
  ];
}
