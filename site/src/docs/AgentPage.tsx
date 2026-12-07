import { Markdown } from "@horizonloop/ui";
import guide from "../../../plugins/horizonui/skills/horizonui/references/agent-bridge.md?raw";

/** #/agent-bridge: the agent bridge guide, the same Markdown agents read at docs/agent-bridge.md and the skill ships. */
export function AgentPage() {
  return (
    <main className="doc-main">
      <Markdown source={guide} />
    </main>
  );
}
