import { Markdown } from "@horizonloop/ui";
import agentBridge from "../../../plugins/horizonui/skills/horizonui/references/agent-bridge.md?raw";
import buildComponent from "../../../plugins/horizonui/skills/horizonui/references/build-a-component.md?raw";

/** The guides, the same Markdown agents read at docs/<id>.md and the skill ships as references. */
export const GUIDES = {
  "agent-bridge": { title: "Agent bridge", source: agentBridge },
  "build-a-component": { title: "Build a component", source: buildComponent },
} as const;
export type GuideId = keyof typeof GUIDES;
export const GUIDE_IDS = Object.keys(GUIDES) as GuideId[];

/** #/agent-bridge, #/build-a-component: one guide. */
export function GuidePage({ guide }: { guide: GuideId }) {
  return (
    <main className="doc-main">
      <Markdown source={GUIDES[guide].source} />
    </main>
  );
}
