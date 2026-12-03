/* The HorizonUI A2UI benchmark: how well models write valid HorizonUI surfaces from @horizonloop/a2ui-agent's system prompt
 * and schema. Every model × prompt gets the kit's systemPrompt plus the user prompt; the answer is validated strictly with the
 * kit's validator, and an invalid answer gets one repair turn with the validator's errors. Records first-try and repaired
 * validity, latency, tokens, cost, components used and catalog coverage, and saves every valid surface's messages.
 *
 * Providers (models.json):
 * - anthropic: the Messages API with the kit's send_surface tool (tools.anthropic()) and tool_choice auto. Native structured
 *   outputs cannot carry this schema (they allow 24 optional and 16 union-typed parameters and no recursion), and the
 *   5.5 models reject forced tool choice, so the tool schema guides the model without constraining it. The system prompt
 *   and tool are cached (cache_control on the system block). A reply in text instead of a tool call is scored too.
 * - openai-compatible: chat completions with response_format json_schema (strictSchema({ descriptions: false })), which
 *   vLLM enforces; endpoint-level body fields (titan: enable_thinking false) are merged into every request.
 * A model whose API rejects the tool or schema falls back to the schema in the prompt and is flagged.
 *
 * Usage: npx tsx scripts/a2ui-bench/run.ts [--dry-run] [--models a,b] [--prompts id,id] [--limit N] [--budget USD] [--publish]
 *   --dry-run   no network: scores the 24 scripted scenarios (site/src/a2ui/live/scenarios.ts) as if a model had answered them
 *   --budget    stop starting new runs once the recorded cost reaches this many USD (default 25)
 *   --publish   also write site/public/a2ui/bench/results.json (implied by a full live run)
 * Keys: ANTHROPIC_API_KEY in .env.bench at the repo root (git-ignored); titan's key from the macOS Keychain. Neither is printed. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  catalogId, componentNames, envelopeSchema, fromStrict, strictSchema, systemPrompt, tools, validate, type Schema, type ValidationResult,
} from "../../packages/a2ui-agent/src/index";
import { SCENARIOS } from "../../site/src/a2ui/live/scenarios";
import { answerMessages } from "./answers";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const HERE = fileURLToPath(new URL(".", import.meta.url));
const ANTHROPIC_VERSION = "2026-10-21";
const MAX_TOKENS = { anthropic: 32000, "openai-compatible": 16000 };
const REQUEST_TIMEOUT_MS = 600_000;
const MAX_RETRIES = 4;
// vLLM bills nothing per token; the schema only shapes decoding. No descriptions: the system prompt has them.
const STRICT_SCHEMA = strictSchema({ descriptions: false });
const TOOL = tools.anthropic();
/* The prompts ask about systems the model cannot see. Without this, careful models answer "I have no data" with an empty
 * state, which says nothing about how they build surfaces. Appended to the kit's system prompt and recorded in the method. */
const BENCH_CONTEXT = "## Context\nYou are the assistant in a developer console demo. When a request needs data, files or results you do not have, make up realistic sample values and build the surface with them, as if your tools had returned them. Answer with a surface only.";

type Provider = "anthropic" | "openai-compatible";
interface Endpoint { name: string; provider: Provider; baseUrl: string; key: { env?: string; keychain?: string }; concurrency: number; body: Record<string, unknown> }
interface Price { input: number; cacheWrite: number; cacheRead: number; output: number }
interface BenchPrompt { id: string; kind: string; prompt: string; expect?: string[] }
interface BenchModel { id: string; label: string; endpoint: string; tier: string; openWeight: boolean; weights?: string; effort?: string; price?: Price }
/** tool: Anthropic send_surface tool; strict: json_schema strictSchema(); prompt: schema in the prompt; replay: dry run. */
type Mode = "tool" | "strict" | "prompt" | "replay";
interface Usage { inputTokens: number; cacheWriteTokens: number; cacheReadTokens: number; outputTokens: number; reasoningTokens: number; costUsd: number | null }
/** `raw`: the start of an invalid answer as the model sent it, for reading failures; left out of the site copy. */
interface Turn { valid: boolean; errors: string[]; latencyMs: number; usage: Usage | null; answeredWith: "tool" | "text"; stopReason: string | null; raw?: string }
interface Row {
  model: string; prompt: string; kind: string; mode: Mode;
  firstTry: Turn | null; repair: Turn | null;
  valid: boolean; repaired: boolean; latencyMs: number; usage: Usage | null;
  components: string[]; expectHit: number | null; surface: string | null; failure: string | null;
}

// ---------- inputs ----------

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === "string");
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const pick = (value: unknown, ...path: (string | number)[]): unknown =>
  path.reduce<unknown>((node, key) => (typeof key === "number" ? (Array.isArray(node) ? node[key] : undefined) : isObject(node) ? node[key] : undefined), value);

function loadPrompts(): BenchPrompt[] {
  const raw = readJson(join(HERE, "prompts.json"));
  if (!Array.isArray(raw)) throw new Error("prompts.json: expected an array");
  return raw.map((p, i) => {
    if (!isObject(p) || typeof p.id !== "string" || typeof p.kind !== "string" || typeof p.prompt !== "string") throw new Error(`prompts.json[${i}]: needs id, kind, prompt`);
    if (p.expect !== undefined && !isStrings(p.expect)) throw new Error(`prompts.json[${i}].expect: expected component names`);
    const unknown = (p.expect ?? []).filter((c) => !componentNames.includes(c));
    if (unknown.length) throw new Error(`prompts.json ${p.id}: not in the catalog: ${unknown.join(", ")}`);
    return { id: p.id, kind: p.kind, prompt: p.prompt, expect: p.expect };
  });
}

function loadModels(): { checked: string; endpoints: Map<string, Endpoint>; models: BenchModel[] } {
  const raw = readJson(join(HERE, "models.json"));
  if (!isObject(raw) || typeof raw.checked !== "string" || !isObject(raw.endpoints) || !Array.isArray(raw.models)) throw new Error("models.json: needs checked, endpoints and models");
  const endpoints = new Map<string, Endpoint>();
  for (const [name, e] of Object.entries(raw.endpoints)) {
    if (!isObject(e) || (e.provider !== "anthropic" && e.provider !== "openai-compatible") || typeof e.baseUrl !== "string" || !isObject(e.key)) {
      throw new Error(`models.json endpoints.${name}: needs provider (anthropic or openai-compatible), baseUrl and key`);
    }
    endpoints.set(name, {
      name, provider: e.provider, baseUrl: e.baseUrl.replace(/\/$/, ""),
      key: { env: typeof e.key.env === "string" ? e.key.env : undefined, keychain: typeof e.key.keychain === "string" ? e.key.keychain : undefined },
      concurrency: typeof e.concurrency === "number" && e.concurrency >= 1 ? e.concurrency : 1, body: isObject(e.body) ? e.body : {},
    });
  }
  const models = raw.models.map((m, i): BenchModel => {
    if (!isObject(m) || typeof m.id !== "string" || typeof m.label !== "string" || typeof m.endpoint !== "string" || typeof m.tier !== "string" || typeof m.openWeight !== "boolean") {
      throw new Error(`models.json models[${i}]: needs id, label, endpoint, tier, openWeight`);
    }
    if (!endpoints.has(m.endpoint)) throw new Error(`models.json ${m.id}: unknown endpoint ${m.endpoint}`);
    const p = m.price;
    const price = isObject(p) && [p.input, p.cacheWrite, p.cacheRead, p.output].every((n) => typeof n === "number")
      ? { input: num(p.input), cacheWrite: num(p.cacheWrite), cacheRead: num(p.cacheRead), output: num(p.output) }
      : undefined;
    return {
      id: m.id, label: m.label, endpoint: m.endpoint, tier: m.tier, openWeight: m.openWeight,
      weights: typeof m.weights === "string" ? m.weights : undefined, effort: typeof m.effort === "string" ? m.effort : undefined, price,
    };
  });
  return { checked: raw.checked, endpoints, models };
}

function loadEnv(): Record<string, string> {
  const file = join(ROOT, ".env.bench");
  if (!existsSync(file)) return {};
  const env: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
}

function readKey(endpoint: Endpoint, env: Record<string, string>): string {
  if (endpoint.key.env) {
    const key = env[endpoint.key.env] ?? process.env[endpoint.key.env];
    if (!key) throw new Error(`${endpoint.name}: ${endpoint.key.env} is not in .env.bench`);
    return key;
  }
  if (endpoint.key.keychain) {
    // Read the way omp does; the key stays in memory only.
    return execFileSync("security", ["find-generic-password", "-s", endpoint.key.keychain, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  }
  throw new Error(`${endpoint.name}: no key source`);
}

function parseArgs(argv: string[]) {
  const value = (name: string) => {
    const i = argv.indexOf(name);
    if (i < 0) return undefined;
    const v = argv[i + 1];
    if (!v || v.startsWith("--")) throw new Error(`${name} needs a value`);
    return v;
  };
  const list = (name: string) => value(name)?.split(",").map((s) => s.trim()).filter(Boolean);
  const positive = (name: string) => {
    const v = value(name);
    if (v === undefined) return undefined;
    const n = Number(v);
    if (!(n > 0)) throw new Error(`${name} needs a positive number`);
    return n;
  };
  return {
    dryRun: argv.includes("--dry-run"), publish: argv.includes("--publish"),
    models: list("--models"), prompts: list("--prompts"), limit: positive("--limit"), budget: positive("--budget") ?? 25,
  };
}

// ---------- scoring (shared by the dry run and live runs) ----------

/** The JSON in a text reply: the reply itself, a fenced block in it, or the outermost object. */
function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*\n([\s\S]*?)\n?```/);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed;
}

/** A tool input is validated as is; strict-schema text is decoded first; any other text is parsed as A2UI JSON. */
function score(answer: Answer, mode: Mode): ValidationResult {
  if (answer.via === "tool") return validate(answer.payload);
  const text = typeof answer.payload === "string" ? answer.payload : "";
  if (!text.trim()) return { ok: false, errors: [{ message: `The reply has no answer (stop reason ${answer.stopReason ?? "unknown"})` }], messages: [] };
  if (mode !== "strict") return validate(extractJson(text));
  let messages: unknown[];
  try {
    messages = fromStrict(extractJson(text));
  } catch (error) {
    return { ok: false, errors: [{ message: `The answer does not decode: ${error instanceof Error ? error.message : String(error)}` }], messages: [] };
  }
  return validate(messages);
}

function componentsUsed(messages: unknown[]): string[] {
  const used = new Set<string>();
  for (const m of messages) {
    if (!isObject(m)) continue;
    // Components arrive in updateComponents or inline in createSurface.
    for (const body of [m.updateComponents, m.createSurface]) {
      const list = isObject(body) && Array.isArray(body.components) ? body.components : [];
      for (const c of list) if (isObject(c) && typeof c.component === "string" && componentNames.includes(c.component)) used.add(c.component);
    }
  }
  return [...used].sort();
}

const errorLines = (result: ValidationResult) => result.errors.slice(0, 12).map((e) => e.message);

function repairPrompt(result: ValidationResult): string {
  return `These messages do not render. The validator found:\n${result.errors.slice(0, 20).map((e) => `- ${e.message}${e.path ? ` (at ${e.path})` : ""}`).join("\n")}\n\nSend the complete corrected answer: every message again, in the same form.`;
}

// ---------- providers ----------

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(`${status}: ${message}`);
  }
}

/** What one turn produced, and how to continue the conversation with a repair request. */
interface Answer {
  payload: unknown; via: "tool" | "text"; usage: Usage | null; latencyMs: number; stopReason: string | null;
  followUp: (note: string) => unknown[];
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<{ json: unknown; latencyMs: number }> {
  const payload = JSON.stringify(body);
  let lastError = "";
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt) await sleep(Math.min(60_000, 3000 * 2 ** (attempt - 1)) + Math.random() * 1000);
    const started = performance.now();
    let res: Response;
    try {
      res = await fetch(url, { method: "POST", body: payload, headers: { "content-type": "application/json", ...headers }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      continue;
    }
    const text = await res.text();
    const latencyMs = Math.round(performance.now() - started);
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    if (res.ok) return { json, latencyMs };
    const message = String(pick(json, "error", "message") ?? text.slice(0, 400));
    // 529 is Anthropic's "overloaded".
    if (res.status === 429 || res.status >= 500) {
      lastError = `${res.status}: ${message}`;
      const retryAfter = Number(res.headers.get("retry-after"));
      if (retryAfter > 0) await sleep(Math.min(60, retryAfter) * 1000);
      continue;
    }
    throw new HttpError(res.status, message);
  }
  throw new Error(`gave up after ${MAX_RETRIES + 1} attempts: ${lastError}`);
}

function cost(price: Price | undefined, u: Omit<Usage, "costUsd">): number | null {
  if (!price) return null;
  return (u.inputTokens * price.input + u.cacheWriteTokens * price.cacheWrite + u.cacheReadTokens * price.cacheRead + u.outputTokens * price.output) / 1e6;
}

async function anthropicTurn(endpoint: Endpoint, key: string, model: BenchModel, mode: Mode, system: string, messages: unknown[]): Promise<Answer> {
  const { json, latencyMs } = await post(`${endpoint.baseUrl}/messages`, { "x-api-key": key, "anthropic-version": ANTHROPIC_VERSION }, {
    model: model.id, max_tokens: MAX_TOKENS.anthropic, messages,
    // The breakpoint on the system block caches the tool definition too: tools come first in the prefix.
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    ...(mode === "tool" ? { tools: [TOOL], tool_choice: { type: "auto" } } : {}),
    ...(model.effort ? { output_config: { effort: model.effort } } : {}),
    ...endpoint.body,
  });
  const content = Array.isArray(pick(json, "content")) ? pick(json, "content") : [];
  const blocks = Array.isArray(content) ? content.filter(isObject) : [];
  const toolUse = blocks.find((b) => b.type === "tool_use" && b.name === TOOL.name);
  const text = blocks.filter((b) => b.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n");
  const u = pick(json, "usage");
  const tokens = {
    inputTokens: num(pick(u, "input_tokens")), cacheWriteTokens: num(pick(u, "cache_creation_input_tokens")),
    cacheReadTokens: num(pick(u, "cache_read_input_tokens")), outputTokens: num(pick(u, "output_tokens")), reasoningTokens: 0,
  };
  const stopReason = pick(json, "stop_reason");
  return {
    payload: toolUse ? toolUse.input : text, via: toolUse ? "tool" : "text", latencyMs,
    usage: { ...tokens, costUsd: cost(model.price, tokens) }, stopReason: typeof stopReason === "string" ? stopReason : null,
    // The assistant turn goes back unchanged (thinking blocks included); a tool call is answered with its result.
    followUp: (note) => [...messages, { role: "assistant", content: blocks },
      { role: "user", content: toolUse ? [{ type: "tool_result", tool_use_id: toolUse.id, is_error: true, content: note }] : note }],
  };
}

async function openaiTurn(endpoint: Endpoint, key: string, model: BenchModel, mode: Mode, system: string, messages: unknown[]): Promise<Answer> {
  const { json, latencyMs } = await post(`${endpoint.baseUrl}/chat/completions`, { authorization: `Bearer ${key}` }, {
    model: model.id, max_tokens: MAX_TOKENS["openai-compatible"], messages: [{ role: "system", content: system }, ...messages],
    ...(mode === "strict" ? { response_format: { type: "json_schema", json_schema: { name: "a2ui_messages", strict: true, schema: STRICT_SCHEMA } } } : {}),
    ...endpoint.body,
  });
  const content = pick(json, "choices", 0, "message", "content");
  const text = typeof content === "string" ? content : "";
  const u = pick(json, "usage");
  const tokens = {
    inputTokens: num(pick(u, "prompt_tokens")), cacheWriteTokens: 0, cacheReadTokens: num(pick(u, "prompt_tokens_details", "cached_tokens")),
    outputTokens: num(pick(u, "completion_tokens")), reasoningTokens: num(pick(u, "completion_tokens_details", "reasoning_tokens")),
  };
  const stopReason = pick(json, "choices", 0, "finish_reason");
  return {
    payload: text, via: "text", latencyMs, usage: { ...tokens, costUsd: cost(model.price, tokens) },
    stopReason: typeof stopReason === "string" ? stopReason : null,
    followUp: (note) => [...messages, { role: "assistant", content: text }, { role: "user", content: note }],
  };
}

/** The schema-in-prompt fallback: the message envelope as JSON Schema; component props come from the catalog section. */
function promptSchema(): Schema {
  const schema = envelopeSchema();
  const defs: Record<string, unknown> = isObject(schema.$defs) ? { ...schema.$defs } : {};
  for (const name of componentNames) delete defs[name];
  defs.Component = {
    type: "object", description: "A catalog component: id, component and the props the catalog section lists for it.",
    properties: { id: { type: "string" }, component: { enum: [...componentNames] } }, required: ["id", "component"],
  };
  return { ...schema, $defs: defs };
}

// ---------- runs ----------

const addUsage = (a: Usage | null, b: Usage | null): Usage | null => (!a ? b : !b ? a : {
  inputTokens: a.inputTokens + b.inputTokens, cacheWriteTokens: a.cacheWriteTokens + b.cacheWriteTokens, cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens,
  outputTokens: a.outputTokens + b.outputTokens, reasoningTokens: a.reasoningTokens + b.reasoningTokens,
  costUsd: a.costUsd === null && b.costUsd === null ? null : (a.costUsd ?? 0) + (b.costUsd ?? 0),
});

interface ModelState { model: BenchModel; endpoint: Endpoint | null; key: string; mode: Mode; fallbackReason: string | null }
interface Context { surfaceDir: string; budget: number; spent: number }

function finish(state: ModelState, p: BenchPrompt, mode: Mode, first: Turn, firstResult: ValidationResult, repair: Turn | null, repairResult: ValidationResult | null, ctx: Context): Row {
  const final = repairResult ?? firstResult;
  let surface: string | null = null;
  if (final.ok) {
    const file = join(ctx.surfaceDir, state.model.id.replace(/[^\w.-]+/g, "_"), `${p.id}.json`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(final.messages, null, 2)}\n`);
    surface = file.slice(ROOT.length);
  }
  const components = componentsUsed(final.messages);
  return {
    model: state.model.id, prompt: p.id, kind: p.kind, mode, firstTry: first, repair, valid: final.ok, repaired: !first.valid && final.ok,
    latencyMs: first.latencyMs + (repair?.latencyMs ?? 0), usage: addUsage(first.usage, repair?.usage ?? null),
    components, expectHit: p.expect?.length ? p.expect.filter((c) => components.includes(c)).length / p.expect.length : null,
    surface, failure: null,
  };
}

const failed = (state: ModelState, p: BenchPrompt, mode: Mode, failure: string): Row => ({
  model: state.model.id, prompt: p.id, kind: p.kind, mode, firstTry: null, repair: null, valid: false, repaired: false,
  latencyMs: 0, usage: null, components: [], expectHit: null, surface: null, failure,
});

async function runLive(state: ModelState, p: BenchPrompt, ctx: Context): Promise<Row> {
  const mode = state.mode;
  const endpoint = state.endpoint;
  if (!endpoint) throw new Error(`${state.model.id}: no endpoint`);
  if (ctx.spent >= ctx.budget) return failed(state, p, mode, `skipped: the recorded cost reached the $${ctx.budget} budget`);
  // The same system prompt for every prompt of a model, so the cached prefix (tool + system) is reused.
  let system = `${systemPrompt({ strict: mode === "strict" })}\n\n${BENCH_CONTEXT}`;
  if (mode === "prompt") system += `\n\n## Output schema\nReply with the JSON object only, no prose or code fences, following this JSON Schema:\n${JSON.stringify(promptSchema())}`;
  const turn = endpoint.provider === "anthropic" ? anthropicTurn : openaiTurn;
  const toTurn = (a: Answer, r: ValidationResult): Turn => ({
    valid: r.ok, errors: errorLines(r), latencyMs: a.latencyMs, usage: a.usage, answeredWith: a.via, stopReason: a.stopReason,
    ...(r.ok ? {} : { raw: (typeof a.payload === "string" ? a.payload : JSON.stringify(a.payload) ?? "").slice(0, 1500) }),
  });
  try {
    const a = await turn(endpoint, state.key, state.model, mode, system, [{ role: "user", content: p.prompt }]);
    ctx.spent += a.usage?.costUsd ?? 0;
    const firstResult = score(a, mode);
    if (firstResult.ok) return finish(state, p, mode, toTurn(a, firstResult), firstResult, null, null, ctx);
    const b = await turn(endpoint, state.key, state.model, mode, system, a.followUp(repairPrompt(firstResult)));
    ctx.spent += b.usage?.costUsd ?? 0;
    const repairResult = score(b, mode);
    return finish(state, p, mode, toTurn(a, firstResult), firstResult, toTurn(b, repairResult), repairResult, ctx);
  } catch (error) {
    // A 400 about the tool or the schema: this API will not take it, so the model answers with the schema in the prompt.
    if (error instanceof HttpError && error.status === 400 && mode !== "prompt" && /schema|tool|response_format|grammar|json/i.test(error.message)) {
      if (state.mode !== "prompt") {
        state.mode = "prompt";
        state.fallbackReason = error.message;
        console.log(`  ! ${state.model.id} rejects the ${mode === "tool" ? "tool" : "schema"} (${error.message.slice(0, 200)}); falling back to the schema in the prompt`);
      }
      return runLive(state, p, ctx);
    }
    return failed(state, p, mode, error instanceof Error ? error.message : String(error));
  }
}

function runDry(state: ModelState, p: BenchPrompt, ctx: Context): Row {
  const scenario = SCENARIOS.find((s) => s.id === p.id);
  if (!scenario) throw new Error(`no scenario ${p.id}`);
  const started = performance.now();
  const answer: Answer = { payload: { messages: answerMessages(scenario, p.id) }, via: "tool", usage: null, latencyMs: 0, stopReason: null, followUp: () => [] };
  const result = score(answer, "replay");
  const first: Turn = { valid: result.ok, errors: errorLines(result), latencyMs: Math.round(performance.now() - started), usage: null, answeredWith: "tool", stopReason: null };
  return finish(state, p, "replay", first, result, null, null, ctx);
}

async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await work(items[next++]);
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
}

// ---------- summary ----------

const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};
const rate = (n: number, of: number) => (of ? Math.round((n / of) * 1000) / 1000 : null);
const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

function summarize(state: ModelState, rows: Row[]) {
  const mine = rows.filter((r) => r.model === state.model.id);
  const answered = mine.filter((r) => !r.failure);
  const used = new Set(mine.flatMap((r) => (r.valid ? r.components : [])));
  const hits = answered.map((r) => r.expectHit).filter((h): h is number => h !== null);
  const sum = (f: (u: Usage) => number) => answered.reduce((total, r) => total + (r.usage ? f(r.usage) : 0), 0);
  const firstLatency = answered.map((r) => r.firstTry?.latencyMs ?? 0);
  const priced = answered.some((r) => r.usage?.costUsd !== null && r.usage?.costUsd !== undefined);
  const m = state.model;
  return {
    id: m.id, label: m.label, endpoint: m.endpoint, provider: state.endpoint?.provider ?? null, tier: m.tier, openWeight: m.openWeight,
    weights: m.weights ?? null, effort: m.effort ?? null, price: m.price ?? null,
    mode: state.mode, schemaFallback: state.mode === "prompt", fallbackReason: state.fallbackReason,
    runs: mine.length, failures: mine.length - answered.length,
    firstTryValid: answered.filter((r) => r.firstTry?.valid).length, firstTryRate: rate(answered.filter((r) => r.firstTry?.valid).length, answered.length),
    valid: answered.filter((r) => r.valid).length, validRate: rate(answered.filter((r) => r.valid).length, answered.length),
    repaired: answered.filter((r) => r.repaired).length,
    answeredWithText: answered.filter((r) => r.firstTry?.answeredWith === "text").length,
    meanLatencyMs: firstLatency.length ? Math.round(firstLatency.reduce((a, b) => a + b, 0) / firstLatency.length) : null,
    medianLatencyMs: median(firstLatency),
    avgInputTokens: answered.length ? Math.round(sum((u) => u.inputTokens + u.cacheWriteTokens + u.cacheReadTokens) / answered.length) : null,
    avgOutputTokens: answered.length ? Math.round(sum((u) => u.outputTokens) / answered.length) : null,
    costUsd: priced ? round(sum((u) => u.costUsd ?? 0), 4) : null,
    coverage: { used: used.size, of: componentNames.length, rate: rate(used.size, componentNames.length), components: [...used].sort() },
    expectHit: hits.length ? round(hits.reduce((a, b) => a + b, 0) / hits.length, 3) : null,
  };
}

// ---------- main ----------

async function servedModels(endpoint: Endpoint, key: string): Promise<string[]> {
  const res = await fetch(`${endpoint.baseUrl}/models`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${endpoint.name}: GET /models returned ${res.status}`);
  const data = pick(await res.json(), "data");
  return Array.isArray(data) ? data.map((m) => pick(m, "id")).filter((id): id is string => typeof id === "string") : [];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const date = new Date().toISOString().slice(0, 10);
  const name = args.dryRun ? `${date}-dry-run` : date;
  const resultsDir = join(HERE, "results");
  const ctx: Context = { surfaceDir: join(resultsDir, name, "surfaces"), budget: args.budget, spent: 0 };

  const { checked, endpoints, models: allModels } = loadModels();
  let prompts: BenchPrompt[] = args.dryRun
    ? SCENARIOS.map((s) => ({ id: s.id, kind: s.kind, prompt: s.prompt, expect: [...new Set(s.components.map((c) => c.component))] }))
    : loadPrompts();
  if (args.prompts) {
    const unknown = args.prompts.filter((id) => !prompts.some((p) => p.id === id));
    if (unknown.length) throw new Error(`unknown prompt ids: ${unknown.join(", ")}`);
    prompts = prompts.filter((p) => args.prompts?.includes(p.id));
  }
  if (args.limit) prompts = prompts.slice(0, args.limit);

  const states: ModelState[] = [];
  if (args.dryRun) {
    states.push({ model: { id: "dry-run/scripted-scenarios", label: "Scripted scenarios (dry run)", endpoint: "none", tier: "dry-run", openWeight: false }, endpoint: null, key: "", mode: "replay", fallbackReason: null });
  } else {
    const unknown = (args.models ?? []).filter((id) => !allModels.some((m) => m.id === id));
    if (unknown.length) throw new Error(`unknown model ids (see models.json): ${unknown.join(", ")}`);
    const env = loadEnv();
    const keys = new Map<string, string>();
    for (const model of args.models ? allModels.filter((m) => args.models?.includes(m.id)) : allModels) {
      const endpoint = endpoints.get(model.endpoint);
      if (!endpoint) continue;
      if (!keys.has(endpoint.name)) keys.set(endpoint.name, readKey(endpoint, env));
      states.push({ model, endpoint, key: keys.get(endpoint.name) ?? "", mode: endpoint.provider === "anthropic" ? "tool" : "strict", fallbackReason: null });
    }
    // Self-hosted gateways serve what is loaded right now: run the listed models they serve.
    for (const endpoint of endpoints.values()) {
      if (endpoint.provider !== "openai-compatible" || !keys.has(endpoint.name)) continue;
      const served = await servedModels(endpoint, keys.get(endpoint.name) ?? "");
      for (const s of states.filter((s) => s.endpoint === endpoint && !served.includes(s.model.id))) {
        console.log(`  - ${s.model.id}: not served by ${endpoint.name} now (it serves ${served.join(", ") || "nothing"}); skipped`);
        states.splice(states.indexOf(s), 1);
      }
    }
  }

  const rows: Row[] = [];
  const log = (row: Row) => {
    rows.push(row);
    const mark = row.failure ? "!" : row.firstTry?.valid ? "✓" : row.valid ? "↻" : "✗";
    const spend = row.usage?.costUsd !== null && row.usage?.costUsd !== undefined ? `, $${row.usage.costUsd.toFixed(4)}` : "";
    console.log(`${mark} ${row.model.padEnd(28)} ${row.prompt.padEnd(26)} ${row.failure ?? `${row.components.length} components, ${row.latencyMs} ms${spend}`}`);
  };
  console.log(`${args.dryRun ? "Dry run: " : ""}${states.length} model(s) × ${prompts.length} prompt(s)${args.dryRun ? "" : `, budget $${args.budget}`}`);
  if (args.dryRun) {
    for (const state of states) for (const p of prompts) log(runDry(state, p, ctx));
  } else {
    // One pool per endpoint at its own concurrency. Each model's first prompt runs before the rest, so a model whose API
    // rejects the tool or schema switches mode once, not mid-batch.
    await Promise.all([...endpoints.values()].map(async (endpoint) => {
      const jobs = states.filter((s) => s.endpoint === endpoint).flatMap((state) => prompts.map((p) => ({ state, p })));
      await pool(jobs.filter((j) => j.p === prompts[0]), endpoint.concurrency, async (j) => log(await runLive(j.state, j.p, ctx)));
      await pool(jobs.filter((j) => j.p !== prompts[0]), endpoint.concurrency, async (j) => log(await runLive(j.state, j.p, ctx)));
    }));
  }

  const order = new Map(prompts.map((p, i) => [p.id, i]));
  rows.sort((a, b) => a.model.localeCompare(b.model) || (order.get(a.prompt) ?? 0) - (order.get(b.prompt) ?? 0));
  const prompt = systemPrompt();
  const kitPackage = readJson(join(ROOT, "packages/a2ui-agent/package.json"));
  const a2uiPackage = readJson(join(ROOT, "packages/a2ui/package.json"));
  const results = {
    date, generatedAt: new Date().toISOString(), dryRun: args.dryRun,
    method: {
      summary: args.dryRun
        ? "Dry run: the 24 scripted scenarios, each sent as one answer (createSurface, the data model, every component), scored like a model's answer. No model was called."
        : "Each model answers each prompt once with the kit's system prompt. An invalid answer gets one repair turn with the validator's errors. Every answer is validated with the kit's validator in strict mode (the renderer's own checks).",
      anthropic: `Messages API (anthropic-version ${ANTHROPIC_VERSION}) with the kit's send_surface tool, tool_choice auto, effort as listed per model, adaptive thinking on (the default), the system prompt and tool cached. The tool schema is not enforced: Anthropic's structured outputs allow 24 optional and 16 union-typed parameters and no recursive schemas, far below this catalog, and the 5.5 models reject forced tool choice. A text reply instead of a tool call is parsed and scored. The repair turn answers the tool call with an error tool_result. Cost is computed from the API's usage at the listed prices.`,
      openaiCompatible: "Chat completions on titan (GPUStack over vLLM 0.33, one GPU box, concurrency 2) with response_format json_schema strictSchema({ descriptions: false }), which vLLM enforces with constrained decoding; thinking off (chat_template_kwargs.enable_thinking false); answers decoded with fromStrict(). Self-hosted: no per-token cost.",
      context: BENCH_CONTEXT,
      firstTry: "valid on the first answer", valid: "valid after at most one repair turn", latency: "of the first answer",
      coverage: "distinct catalog components in the model's valid answers", expectHit: "share of the prompt's expected components the answer used",
      modelsChecked: checked, maxTokens: MAX_TOKENS,
    },
    versions: {
      kit: pick(kitPackage, "version"), a2ui: pick(a2uiPackage, "version"), catalogId, protocol: "1.0", node: process.version,
      systemPromptTokens: Math.round(prompt.length / 4), toolSchemaBytes: JSON.stringify(TOOL.input_schema).length, strictSchemaBytes: JSON.stringify(STRICT_SCHEMA).length,
    },
    kinds: [...new Set(prompts.map((p) => p.kind))],
    prompts: prompts.map((p) => ({ id: p.id, kind: p.kind, prompt: p.prompt, expect: p.expect ?? [] })),
    models: states.map((s) => summarize(s, rows)),
    totalCostUsd: round(rows.reduce((total, r) => total + (r.usage?.costUsd ?? 0), 0), 4),
    rows,
  };
  mkdirSync(resultsDir, { recursive: true });
  const file = join(resultsDir, `${name}.json`);
  writeFileSync(file, `${JSON.stringify(results, null, 2)}\n`);
  console.log(`\nWrote ${file.slice(ROOT.length)}`);
  const full = !args.dryRun && !args.models && !args.prompts && !args.limit;
  if (args.publish || full) {
    const site = join(ROOT, "site/public/a2ui/bench/results.json");
    mkdirSync(dirname(site), { recursive: true });
    const published = { ...results, rows: results.rows.map((r) => ({ ...r, firstTry: r.firstTry && { ...r.firstTry, raw: undefined }, repair: r.repair && { ...r.repair, raw: undefined } })) };
    writeFileSync(site, `${JSON.stringify(published, null, 2)}\n`);
    console.log(`Wrote ${site.slice(ROOT.length)}`);
  }
  for (const m of results.models) {
    const answered = m.runs - m.failures;
    console.log(`${m.id}: ${m.valid}/${answered} valid (${m.firstTryValid} first try, ${m.repaired} repaired), mean ${m.meanLatencyMs} ms, coverage ${m.coverage.used}/${m.coverage.of}${m.costUsd === null ? "" : `, $${m.costUsd}`}${m.schemaFallback ? ", schema in prompt" : ""}${m.failures ? `, ${m.failures} failed` : ""}`);
  }
  console.log(`Total recorded cost: $${results.totalCostUsd}`);
}

await main();
