/* The dry run replays each recorded answer through the agent and must rebuild its fixture exactly; the two model
 * clients are checked against a local server that streams the same answers in each API's event format. */
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { RendererState, validatePayload, type AgentToRendererMessage } from "@a2ui/agent";
import { HorizonAgent, type AnswerPart } from "../src/agent";
import { anthropic, openAiCompatible, readTranscript, replay, transcriptNames, type ModelSource } from "../src/models";
import { readFixture, transcriptFor } from "../src/record";

const agent = new HorizonAgent();
const catalogs = agent.processor().catalogs;
const names = transcriptNames();

async function collect(source: ModelSource, prompt = "") {
  const parts: AnswerPart[] = [];
  for await (const part of agent.answer(source({ system: agent.systemPrompt(), prompt }))) parts.push(part);
  return {
    text: parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(""),
    messages: parts.flatMap((p) => (p.type === "a2ui" ? p.messages : [])),
    errors: parts.flatMap((p) => (p.type === "error" ? [p.error] : [])),
  };
}

/** Every surface's components and data model once the messages are applied. */
function snapshot(messages: AgentToRendererMessage[]) {
  const state = new RendererState(catalogs);
  state.apply(messages);
  return Object.fromEntries(state.surfaceIds.map((id) => {
    const surface = state.getSurface(id)!;
    const components = Object.fromEntries([...surface.componentsModel.entries].map(([cid, c]) => [cid, { type: c.type, props: c.properties }]));
    return [id, { components, data: surface.dataModel.get("/") }];
  }));
}

test("there is a recorded answer for each of the four shared fixtures", () => {
  for (const name of ["approval-card", "run-summary", "settings-form", "diff-review"]) ok(names.includes(name), name);
});

test("recorded answers match their fixtures (run `npm run transcripts`)", () => {
  for (const name of names) deepStrictEqual(readTranscript(name), transcriptFor(name, agent), name);
});

test("the system prompt carries the Express rules and the HorizonUI catalog", () => {
  const prompt = agent.systemPrompt();
  ok(prompt.includes("A2UI Express"));
  for (const component of ["PermissionPrompt", "DiffReview", "DataGrid", "FormField", "Column"]) ok(prompt.includes(component), component);
});

for (const name of names) {
  test(`dry run: ${name} streams the fixture's surface, every message valid`, async () => {
    const { text, messages, errors } = await collect(replay(readTranscript(name)));
    deepStrictEqual(errors, []);
    ok(text.trim().length > 0, "the answer's sentence");
    ok(messages.length > 1, "streamed in more than one message");
    validatePayload(catalogs, messages);
    const expected = snapshot(readFixture(name));
    const surfaces = Object.values(expected);
    ok(surfaces.length > 0 && surfaces.every((s) => Object.keys(s.components).length > 1 && s.data !== undefined), "the fixture has a surface");
    deepStrictEqual(snapshot(messages), expected);
  });
}

test("the CLI dry run prints JSON Lines a renderer can process", () => {
  const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
  const run = spawnSync(process.execPath, ["--import", "tsx", cli, "--dry-run", "settings-form", "--delay", "0"], { encoding: "utf8" });
  equal(run.status, 0, run.stderr);
  const messages = run.stdout.trim().split("\n").map((line) => JSON.parse(line) as AgentToRendererMessage);
  validatePayload(catalogs, messages);
  deepStrictEqual(snapshot(messages), snapshot(readFixture("settings-form")));
  ok(run.stderr.includes("These settings apply to new runs"));
});

test("without a key or a dry run the CLI says what to set", () => {
  const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
  const env = { ...process.env, ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "" };
  const run = spawnSync(process.execPath, ["--import", "tsx", cli, "Show me the last run"], { encoding: "utf8", env });
  equal(run.status, 2);
  ok(run.stderr.includes("ANTHROPIC_API_KEY or OPENAI_API_KEY"));
});

/* ---------------------------------------------------------------- the model clients, against a local server */

let server: Server;
let base = "";
const requests: { path: string; headers: Record<string, unknown>; body: Record<string, unknown> }[] = [];

/** The recorded answer in chunks, framed as each API frames its stream. */
const chunks = (text: string) => text.match(/[\s\S]{1,17}/g) ?? [];
const openAiEvents = (text: string) => [
  ...chunks(text).map((c) => `data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: c } }] })}\n\n`),
  "data: [DONE]\n\n",
];
const anthropicEvents = (text: string) => [
  `event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { id: "m" } })}\n\n`,
  `event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } })}\n\n`,
  ...chunks(text).map((c) => `event: content_block_delta\r\ndata: ${JSON.stringify({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: c } })}\r\n\r\n`),
  `event: message_stop\ndata: ${JSON.stringify({ type: "message_stop" })}\n\n`,
];

before(async () => {
  const answer = readTranscript("run-summary").response;
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      requests.push({ path: req.url ?? "", headers: req.headers, body: JSON.parse(raw) });
      const events = req.url === "/v1/chat/completions" ? openAiEvents(answer) : anthropicEvents(answer);
      res.writeHead(200, { "content-type": "text/event-stream" });
      // Split events across writes too, so the reader has to join them.
      const body = events.join("");
      for (let i = 0; i < body.length; i += 101) res.write(body.slice(i, i + 101));
      res.end();
    });
  });
  const listening = Promise.withResolvers<void>();
  server.listen(0, "127.0.0.1", listening.resolve);
  await listening.promise;
  const address = server.address();
  base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
});
after(() => {
  const closed = Promise.withResolvers<void>();
  server.close(() => closed.resolve());
  return closed.promise;
});

test("an OpenAI-compatible stream yields the same surface", async () => {
  const { messages, errors } = await collect(openAiCompatible({ apiKey: "k", model: "m", baseUrl: `${base}/v1` }), "How did the run go?");
  deepStrictEqual(errors, []);
  deepStrictEqual(snapshot(messages), snapshot(readFixture("run-summary")));
  const request = requests.at(-1)!;
  equal(request.path, "/v1/chat/completions");
  equal(request.headers.authorization, "Bearer k");
  deepStrictEqual(request.body.stream, true);
  ok(JSON.stringify(request.body.messages).includes("A2UI Express"));
});

test("an Anthropic stream yields the same surface", async () => {
  const { messages, errors } = await collect(anthropic({ apiKey: "k", model: "m", baseUrl: base }), "How did the run go?");
  deepStrictEqual(errors, []);
  deepStrictEqual(snapshot(messages), snapshot(readFixture("run-summary")));
  const request = requests.at(-1)!;
  equal(request.path, "/v1/messages");
  equal(request.headers["x-api-key"], "k");
  ok(String(request.body.system).includes("A2UI Express"));
});
