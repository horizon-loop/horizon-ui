/* npm start -- "<prompt>"                  ask a model (ANTHROPIC_API_KEY or OPENAI_API_KEY, and A2UI_MODEL)
 * npm run dry-run -- [transcript]         replay a recorded answer instead (transcripts/, default approval-card)
 *
 * A2UI messages go to stdout as JSON Lines, ready for a renderer (`processor.processMessages`); the answer's text and
 * any rejected block go to stderr. --print-prompt prints the system prompt and exits. */
import { parseArgs } from "node:util";
import { HorizonAgent } from "./agent";
import { modelFromEnv, readTranscript, replay, transcriptNames, type ModelSource } from "./models";

const USAGE = `Usage:
  npm start -- "<prompt>"              stream an answer from the model in the environment
  npm run dry-run -- [name]            replay a recorded answer: ${transcriptNames().join(", ")}

Options:
  --delay <ms>       pause between replayed chunks (default 15)
  --print-prompt     print the system prompt and exit

Environment: ANTHROPIC_API_KEY, or OPENAI_API_KEY with OPENAI_BASE_URL for any OpenAI-compatible server;
A2UI_MODEL names the model.`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "dry-run": { type: "boolean", default: false },
      delay: { type: "string", default: "15" },
      "print-prompt": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return 0;
  }

  const agent = new HorizonAgent();
  const processor = agent.processor();
  const system = agent.systemPrompt(processor);
  if (values["print-prompt"]) {
    console.log(system);
    return 0;
  }

  let source: ModelSource;
  let prompt: string;
  if (values["dry-run"]) {
    const name = positionals[0] ?? "approval-card";
    if (!transcriptNames().includes(name)) {
      console.error(`No recorded answer named "${name}". Recorded: ${transcriptNames().join(", ")}.`);
      return 2;
    }
    const transcript = readTranscript(name);
    prompt = transcript.prompt;
    source = replay(transcript, Number(values.delay));
    console.error(`dry run: replaying transcripts/${name}.json`);
  } else {
    prompt = positionals.join(" ").trim();
    const model = modelFromEnv();
    if (!prompt || !model) {
      console.error(!prompt ? "Give a prompt." : "No model: set ANTHROPIC_API_KEY or OPENAI_API_KEY, and A2UI_MODEL. Or try --dry-run.");
      console.error(`\n${USAGE}`);
      return 2;
    }
    source = model.source;
    console.error(`model: ${model.name}`);
  }
  console.error(`> ${prompt}\n`);

  let rejected = 0;
  for await (const part of agent.answer(source({ system, prompt }), processor)) {
    if (part.type === "text") process.stderr.write(part.text);
    else if (part.type === "a2ui") for (const message of part.messages) process.stdout.write(`${JSON.stringify(message)}\n`);
    else {
      rejected++;
      console.error(`\n[rejected block] ${part.error.message}`);
    }
  }
  process.stderr.write("\n");
  return rejected ? 1 : 0;
}

main().then((code) => { process.exitCode = code; }, (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
