/* Writes transcripts/: one answer per shared fixture (a2ui/fixtures), as a model writes it in the Express format, so
 * the dry run streams the same surfaces every HorizonUI renderer is checked against. The A2UI SDK's decompiler turns
 * each fixture's messages into Express. `npm run transcripts` after a fixture changes; the test fails while one is stale. */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ExpressDecompiler, type AgentToRendererMessage } from "@a2ui/agent";
import { HorizonAgent } from "./agent";
import { TRANSCRIPTS_DIR, type Transcript } from "./models";

export const FIXTURES_DIR = fileURLToPath(new URL("../../../a2ui/fixtures/", import.meta.url));

/** The user's prompt and the sentence the answer opens with, per fixture. */
const TURNS: Record<string, { prompt: string; intro: string }> = {
  "approval-card": {
    prompt: "Apollo wants to run the billing migration on production. Ask me before it does.",
    intro: "Apollo is waiting for your approval before it runs the migration on production.",
  },
  "run-summary": {
    prompt: "How did the last run of the invoice task go?",
    intro: "Here is the summary of the last run.",
  },
  "settings-form": {
    prompt: "Let me change the agent's settings for this workspace.",
    intro: "These settings apply to new runs in this workspace.",
  },
  "diff-review": {
    prompt: "Show me the changes to review before I merge.",
    intro: "Here are the changes waiting for your review.",
  },
};

export function readFixture(name: string): AgentToRendererMessage[] {
  return JSON.parse(readFileSync(`${FIXTURES_DIR}${name}.json`, "utf8")) as AgentToRendererMessage[];
}

/** A fixture as a model's answer: a sentence, then the surface in Express inside `<a2ui>` tags. */
export function transcriptFor(name: string, agent = new HorizonAgent()): Transcript {
  const turn = TURNS[name] ?? { prompt: `Show the ${name.replace(/-/g, " ")} surface.`, intro: "Here it is." };
  const express = new ExpressDecompiler(agent.processor().catalogs, "1.0").decompile(readFixture(name), true);
  return { prompt: turn.prompt, response: `${turn.intro}\n\n<a2ui>\n${express}\n</a2ui>\n` };
}

export const fixtureNames = (): string[] => readdirSync(FIXTURES_DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const agent = new HorizonAgent();
  for (const name of fixtureNames()) {
    writeFileSync(`${TRANSCRIPTS_DIR}${name}.json`, `${JSON.stringify(transcriptFor(name, agent), null, 2)}\n`);
    console.log(`transcripts/${name}.json`);
  }
}
