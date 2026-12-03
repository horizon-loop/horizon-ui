/* The HorizonUI A2UI benchmark: how well models write valid HorizonUI surfaces from @horizonloop/a2ui-agent's system prompt
 * and schema. Every model × prompt gets the kit's systemPrompt plus the user prompt; the answer is validated strictly with the
 * kit's validator, and an invalid answer gets one repair turn with the validator's errors. Records first-try (raw and after
 * normalization) and repaired validity, latency, tokens, cost, components used and catalog coverage, and saves every valid
 * surface's messages.
 *
 * Providers (models.json):
 * - anthropic: the Messages API with native structured outputs (output_config.format) and the kit's compactSchema(),
 *   decoded with fromCompact(). The full catalog schema is beyond Anthropic's structured-output limits (no recursion, 24
 *   optional and 16 union-typed parameters); the compact one has none of those. If the API rejects it, the model falls back
 *   to the send_surface tool (tools.anthropic(), tool_choice auto: the 5.5 models reject forced tool choice). The system
 *   prompt is cached (cache_control on the system block).
 * - openai-compatible: chat completions with response_format json_schema (strictSchema({ descriptions: false })), which
 *   vLLM enforces; endpoint-level body fields (titan: enable_thinking false) are merged into every request.
 * A model whose API rejects the tool too answers with the schema in the prompt and is flagged.
 *
 * Usage: npx tsx scripts/a2ui-bench/run.ts [--dry-run] [--models a,b] [--prompts id,id] [--limit N] [--budget USD|endpoint=USD,...] [--keep FILE] [--publish]
 *   --dry-run   no network: scores the 24 scripted scenarios (site/src/a2ui/live/scenarios.ts) as if a model had answered them
 *   --budget    per endpoint, stop starting new runs once its recorded cost reaches this many USD (default 25 each);
 *               "google=1.5,cerebras=8" sets endpoints separately, a bare number applies to every endpoint
 *   --keep      a results file whose models that are not run now are carried into these results (rows and summaries)
 *   --resume    reuse the answered rows in results/<date>.partial.jsonl, which a live run appends to as it goes, and run
 *               only the rest (an interrupted run loses nothing it paid for)
 *   --publish   also write site/public/a2ui/bench/results.json (implied by a full live run)
 * Keys: ANTHROPIC_API_KEY in .env.bench at the repo root (git-ignored); titan's key from the macOS Keychain. Neither is printed. */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  catalogId, compactSchema, componentNames, envelopeSchema, fromCompact, fromStrict, strictSchema, systemPrompt, tools, validate, type Schema, type ValidationResult,
} from "../../packages/a2ui-agent/src/index";
import { SCENARIOS } from "../../site/src/a2ui/live/scenarios";
import { answerMessages } from "./answers";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const HERE = fileURLToPath(new URL(".", import.meta.url));
const ANTHROPIC_VERSION = "2026-10-21";
const MAX_TOKENS = { anthropic: 32000, "openai-compatible": 16000, "openai-codex": 32000, google: 32000 };
const REQUEST_TIMEOUT_MS = 600_000;
const MAX_RETRIES = 4;
// vLLM bills nothing per token; the schema only shapes decoding. No descriptions: the system prompt has them.
const STRICT_SCHEMA = strictSchema({ descriptions: false });
const TOOL = tools.anthropic();
const COMPACT_SCHEMA = compactSchema();
/* The prompts ask about systems the model cannot see. Without this, careful models answer "I have no data" with an empty
 * state, which says nothing about how they build surfaces. Appended to the kit's system prompt and recorded in the method. */
const BENCH_CONTEXT = "## Context\nYou are the assistant in a developer console demo. When a request needs data, files or results you do not have, make up realistic sample values and build the surface with them, as if your tools had returned them. Answer with a surface only.";

type Provider = "anthropic" | "openai-compatible" | "openai-codex" | "google";
/** billing "subscription": calls go through a ChatGPT/Gemini subscription login; "self-hosted": our own GPU. Neither has
 * a per-token cost to record. */
interface Endpoint {
  name: string; provider: Provider; baseUrl: string; key: { env?: string; keychain?: string; omp?: string }; concurrency: number;
  body: Record<string, unknown>; billing: "api" | "subscription" | "self-hosted";
}
interface Price { input: number; cacheWrite: number; cacheRead: number; output: number }
interface BenchPrompt { id: string; kind: string; prompt: string; expect?: string[] }
/** encoding: the schema the model answers in, when it differs from its endpoint's default (titan strict, others compact). */
interface BenchModel { id: string; label: string; endpoint: string; tier: string; openWeight: boolean; weights?: string; effort?: string; price?: Price; encoding?: "strict" | "compact" }
/** compact: Anthropic structured outputs with compactSchema(); tool: Anthropic send_surface tool; strict: json_schema
 * strictSchema(); prompt: schema in the prompt; replay: dry run. */
type Mode = "compact" | "tool" | "strict" | "prompt" | "replay";
interface Usage { inputTokens: number; cacheWriteTokens: number; cacheReadTokens: number; outputTokens: number; reasoningTokens: number; costUsd: number | null }
/** valid: well-formed as sent. normalizedValid: valid once the validator repaired the envelope (`normalized` says how,
 * e.g. messages sent as JSON text). `raw`: the start of an invalid answer, for reading failures; left out of the site copy. */
interface Turn {
  valid: boolean; normalizedValid: boolean; normalized: string[]; errors: string[]; latencyMs: number; usage: Usage | null;
  answeredWith: "tool" | "text"; stopReason: string | null; raw?: string;
  /** The upstream provider that served the answer, when a router reports it (OpenRouter's `provider`). */
  servedBy?: string;
}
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
    if (!isObject(e) || (e.provider !== "anthropic" && e.provider !== "openai-compatible" && e.provider !== "openai-codex" && e.provider !== "google") || typeof e.baseUrl !== "string" || !isObject(e.key)) {
      throw new Error(`models.json endpoints.${name}: needs provider (anthropic, openai-compatible, openai-codex or google), baseUrl and key`);
    }
    endpoints.set(name, {
      name, provider: e.provider, baseUrl: e.baseUrl.replace(/\/$/, ""),
      key: {
        env: typeof e.key.env === "string" ? e.key.env : undefined, keychain: typeof e.key.keychain === "string" ? e.key.keychain : undefined,
        omp: typeof e.key.omp === "string" ? e.key.omp : undefined,
      },
      concurrency: typeof e.concurrency === "number" && e.concurrency >= 1 ? e.concurrency : 1, body: isObject(e.body) ? e.body : {},
      billing: e.billing === "subscription" || e.billing === "self-hosted" ? e.billing : "api",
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
      encoding: m.encoding === "strict" || m.encoding === "compact" ? m.encoding : undefined,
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
  if (endpoint.key.omp) return ompToken(endpoint.key.omp);
  throw new Error(`${endpoint.name}: no key source`);
}

/** An OAuth token from omp's login for `provider`; omp refreshes it when it has expired. Never printed or stored. */
function ompToken(provider: string): string {
  return execFileSync("omp", ["token", provider], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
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
    models: list("--models"), prompts: list("--prompts"), limit: positive("--limit"), budgets: budgets(value("--budget")), keep: value("--keep"),
    resume: argv.includes("--resume"),
  };
}

/** "8" (every endpoint) or "google=1.5,cerebras=8": the budget in USD per endpoint name, "*" for the rest. */
function budgets(spec: string | undefined): Map<string, number> {
  const out = new Map<string, number>([["*", 25]]);
  if (!spec) return out;
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [name, usd] = part.includes("=") ? part.split("=") : ["*", part];
    const n = Number(usd);
    if (!(n > 0)) throw new Error(`--budget: ${part} is not a positive amount`);
    out.set(name.trim(), n);
  }
  return out;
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

/** A tool input is validated as is; strict- and compact-schema text is decoded first; any other text is parsed as A2UI JSON. */
function score(answer: Answer, mode: Mode): ValidationResult {
  if (answer.via === "tool") return mode === "compact" ? decodeAndValidate(() => fromCompact(answer.payload)) : validate(answer.payload);
  const text = typeof answer.payload === "string" ? answer.payload : "";
  if (!text.trim()) return { ok: false, errors: [{ message: `The reply has no answer (stop reason ${answer.stopReason ?? "unknown"})` }], messages: [], normalized: [] };
  if (mode === "strict") return decodeAndValidate(() => fromStrict(extractJson(text)));
  if (mode === "compact") return decodeAndValidate(() => fromCompact(extractJson(text)));
  return validate(extractJson(text));
}

function decodeAndValidate(decode: () => unknown[]): ValidationResult {
  let messages: unknown[];
  try {
    messages = decode();
  } catch (error) {
    return { ok: false, errors: [{ message: `The answer does not decode: ${error instanceof Error ? error.message : String(error)}` }], messages: [], normalized: [] };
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
  payload: unknown; via: "tool" | "text"; usage: Usage | null; latencyMs: number; stopReason: string | null; servedBy?: string;
  followUp: (note: string) => unknown[];
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<{ json: unknown; text: string; latencyMs: number }> {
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
    if (res.ok) return { json, text, latencyMs };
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
    // Effort and the structured-output format share output_config.
    ...(model.effort || mode === "compact"
      ? { output_config: { ...(model.effort ? { effort: model.effort } : {}), ...(mode === "compact" ? { format: { type: "json_schema", schema: COMPACT_SCHEMA } } : {}) } }
      : {}),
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
    ...(model.effort ? { reasoning_effort: model.effort } : {}),
    ...(mode === "strict" ? { response_format: { type: "json_schema", json_schema: { name: "a2ui_messages", strict: true, schema: STRICT_SCHEMA } } } : {}),
    ...(mode === "compact" ? { response_format: { type: "json_schema", json_schema: { name: "a2ui_messages", strict: true, schema: COMPACT_SCHEMA } } } : {}),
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
  // OpenRouter reports what the request cost and which provider served it; prefer that to list prices.
  const reported = pick(u, "cost");
  const servedBy = pick(json, "provider");
  return {
    payload: text, via: "text", latencyMs, usage: { ...tokens, costUsd: typeof reported === "number" ? reported : cost(model.price, tokens) },
    ...(typeof servedBy === "string" ? { servedBy } : {}),
    stopReason: typeof stopReason === "string" ? stopReason : null,
    followUp: (note) => [...messages, { role: "assistant", content: text }, { role: "user", content: note }],
  };
}

/** The ChatGPT Codex Responses backend, the way omp calls it with a ChatGPT login: the OAuth token, the account id from
 * its claims, server-sent events. Structured outputs go in text.format. */
async function codexTurn(endpoint: Endpoint, _key: string, model: BenchModel, mode: Mode, system: string, messages: unknown[]): Promise<Answer> {
  // A fresh token per request: omp refreshes it when it expires during a long run.
  const token = endpoint.key.omp ? ompToken(endpoint.key.omp) : _key;
  const claims: unknown = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8") || "{}");
  const account = pick(claims, "https://api.openai.com/auth", "chatgpt_account_id");
  const input = messages.filter(isObject).map((m) => ({
    role: m.role, content: [{ type: m.role === "assistant" ? "output_text" : "input_text", text: typeof m.content === "string" ? m.content : "" }],
  }));
  const { text: stream, latencyMs } = await post(`${endpoint.baseUrl}/codex/responses`, {
    authorization: `Bearer ${token}`, ...(typeof account === "string" ? { "chatgpt-account-id": account } : {}),
    originator: "omp", version: "0.172.0", "user-agent": "horizonui-a2ui-bench", accept: "text/event-stream",
  }, {
    model: model.id, instructions: system, input, stream: true, store: false,
    ...(model.effort ? { reasoning: { effort: model.effort } } : {}),
    ...(mode === "compact" ? { text: { format: { type: "json_schema", name: "a2ui_messages", strict: true, schema: COMPACT_SCHEMA } } } : {}),
    ...endpoint.body,
  });
  const events = stream.split("\n\n").map((chunk) => {
    const data = chunk.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
    try {
      return data ? JSON.parse(data) : undefined;
    } catch {
      return undefined;
    }
  });
  const failure = events.find((e) => pick(e, "type") === "response.failed" || pick(e, "type") === "error");
  if (failure) throw new Error(`codex: ${String(pick(failure, "response", "error", "message") ?? pick(failure, "message") ?? "response failed")}`);
  const response = pick(events.find((e) => pick(e, "type") === "response.completed" || pick(e, "type") === "response.incomplete"), "response");
  const output = pick(response, "output");
  const text = (Array.isArray(output) ? output : []).flatMap((o) => {
    const content = pick(o, "content");
    return Array.isArray(content) ? content : [];
  }).filter((c) => pick(c, "type") === "output_text").map((c) => String(pick(c, "text") ?? "")).join("");
  const u = pick(response, "usage");
  const cached = num(pick(u, "input_tokens_details", "cached_tokens"));
  const tokens = {
    inputTokens: num(pick(u, "input_tokens")) - cached, cacheWriteTokens: 0, cacheReadTokens: cached,
    outputTokens: num(pick(u, "output_tokens")), reasoningTokens: num(pick(u, "output_tokens_details", "reasoning_tokens")),
  };
  const status = pick(response, "status");
  return {
    payload: text, via: "text", latencyMs, usage: { ...tokens, costUsd: endpoint.billing === "subscription" ? null : cost(model.price, tokens) },
    stopReason: typeof status === "string" ? status : null,
    followUp: (note) => [...messages, { role: "assistant", content: text }, { role: "user", content: note }],
  };
}

/** The Gemini API's generateContent with JSON output constrained by responseJsonSchema. Thinking depth follows the
 * model's effort (thinkingLevel); thought parts are left out of the answer but go back unchanged in a repair turn. */
async function googleTurn(endpoint: Endpoint, key: string, model: BenchModel, mode: Mode, system: string, messages: unknown[]): Promise<Answer> {
  // A repair turn carries the model's own content (with its thought signatures) as returned.
  const contents = messages.filter(isObject).map((m) => (isObject(m.raw) ? m.raw : { role: m.role === "assistant" ? "model" : "user", parts: [{ text: typeof m.content === "string" ? m.content : "" }] }));
  const { json, latencyMs } = await post(`${endpoint.baseUrl}/models/${model.id}:generateContent`, { "x-goog-api-key": key }, {
    systemInstruction: { parts: [{ text: system }] }, contents,
    generationConfig: {
      maxOutputTokens: MAX_TOKENS.google,
      ...(mode === "compact" ? { responseMimeType: "application/json", responseJsonSchema: COMPACT_SCHEMA } : {}),
      ...(model.effort ? { thinkingConfig: { thinkingLevel: model.effort } } : {}),
    },
    ...endpoint.body,
  });
  const content = pick(json, "candidates", 0, "content");
  const parts = pick(content, "parts");
  const text = (Array.isArray(parts) ? parts : []).filter((p) => isObject(p) && p.thought !== true && typeof p.text === "string").map((p) => String(pick(p, "text"))).join("");
  const u = pick(json, "usageMetadata");
  const cached = num(pick(u, "cachedContentTokenCount"));
  const tokens = {
    inputTokens: num(pick(u, "promptTokenCount")) - cached, cacheWriteTokens: 0, cacheReadTokens: cached,
    // Gemini bills thinking at the output price; outputTokens includes it, reasoningTokens says how much of it it was.
    outputTokens: num(pick(u, "candidatesTokenCount")) + num(pick(u, "thoughtsTokenCount")), reasoningTokens: num(pick(u, "thoughtsTokenCount")),
  };
  const finish = pick(json, "candidates", 0, "finishReason");
  return {
    payload: text, via: "text", latencyMs, usage: { ...tokens, costUsd: cost(model.price, tokens) },
    stopReason: typeof finish === "string" ? finish : null,
    followUp: (note) => [...messages, { role: "assistant", content: text, raw: isObject(content) ? content : undefined }, { role: "user", content: note }],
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
interface Context { surfaceDir: string; budgets: Map<string, number>; spent: Map<string, number> }

/** Models fill prompts like "rotate the Stripe keys" with realistic made-up keys; mask anything key-shaped before it is written,
 * so published answers never look like leaked credentials (and pass push protection). */
const SECRET_SHAPES = /\b((?:sk|rk|pk|whsec)_(?:live|test)_|ghp_|gho_|github_pat_|xox[abpr]-|AKIA|AIza|sk-(?:ant-|proj-|or-)?)[A-Za-z0-9_-]{12,}/g;
const maskSecrets = (json: string) => json.replace(SECRET_SHAPES, (_match, prefix: string) => `${prefix}••••`);

function finish(state: ModelState, p: BenchPrompt, mode: Mode, first: Turn, firstResult: ValidationResult, repair: Turn | null, repairResult: ValidationResult | null, ctx: Context): Row {
  const final = repairResult ?? firstResult;
  let surface: string | null = null;
  if (final.ok) {
    const file = join(ctx.surfaceDir, state.model.id.replace(/[^\w.-]+/g, "_"), `${p.id}.json`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, maskSecrets(`${JSON.stringify(final.messages, null, 2)}\n`));
    surface = file.slice(ROOT.length);
  }
  const components = componentsUsed(final.messages);
  return {
    model: state.model.id, prompt: p.id, kind: p.kind, mode, firstTry: first, repair, valid: final.ok, repaired: !first.normalizedValid && final.ok,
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
  const budget = ctx.budgets.get(endpoint.name) ?? ctx.budgets.get("*") ?? 25;
  const spend = (usage: Usage | null) => ctx.spent.set(endpoint.name, (ctx.spent.get(endpoint.name) ?? 0) + (usage?.costUsd ?? 0));
  if ((ctx.spent.get(endpoint.name) ?? 0) >= budget) return failed(state, p, mode, `skipped: the recorded cost reached the $${budget} budget`);
  // The same system prompt for every prompt of a model, so the cached prefix (tool + system) is reused.
  let system = `${systemPrompt({ encoding: mode === "strict" ? "strict" : mode === "compact" ? "compact" : "a2ui" })}\n\n${BENCH_CONTEXT}`;
  if (mode === "prompt") system += `\n\n## Output schema\nReply with the JSON object only, no prose or code fences, following this JSON Schema:\n${JSON.stringify(promptSchema())}`;
  const turn = { anthropic: anthropicTurn, "openai-compatible": openaiTurn, "openai-codex": codexTurn, google: googleTurn }[endpoint.provider];
  const toTurn = (a: Answer, r: ValidationResult): Turn => ({
    valid: r.ok && r.normalized.length === 0, normalizedValid: r.ok, normalized: r.normalized,
    errors: errorLines(r), latencyMs: a.latencyMs, usage: a.usage, answeredWith: a.via, stopReason: a.stopReason, ...(a.servedBy ? { servedBy: a.servedBy } : {}),
    ...(r.ok ? {} : { raw: (typeof a.payload === "string" ? a.payload : JSON.stringify(a.payload) ?? "").slice(0, 1500) }),
  });
  try {
    const a = await turn(endpoint, state.key, state.model, mode, system, [{ role: "user", content: p.prompt }]);
    spend(a.usage);
    const firstResult = score(a, mode);
    if (firstResult.ok) return finish(state, p, mode, toTurn(a, firstResult), firstResult, null, null, ctx);
    const b = await turn(endpoint, state.key, state.model, mode, system, a.followUp(repairPrompt(firstResult)));
    spend(b.usage);
    const repairResult = score(b, mode);
    return finish(state, p, mode, toTurn(a, firstResult), firstResult, toTurn(b, repairResult), repairResult, ctx);
  } catch (error) {
    // A 400 about the schema or tool: this API will not take it. Compact falls back to the tool, the tool to the schema
    // in the prompt.
    if (error instanceof HttpError && error.status === 400 && mode !== "prompt" && /schema|tool|response_format|grammar|json|output_config|format/i.test(error.message)) {
      // Only the Anthropic endpoint has a tool path; others go straight to the schema in the prompt.
      const next: Mode = mode === "compact" && endpoint.provider === "anthropic" ? "tool" : "prompt";
      if (state.mode === mode) {
        state.mode = next;
        state.fallbackReason = error.message;
        console.log(`  ! ${state.model.id} rejects the ${mode === "compact" ? "compact schema" : mode === "tool" ? "tool" : "schema"} (${error.message.slice(0, 300)}); falling back to ${next === "tool" ? "the send_surface tool" : "the schema in the prompt"}`);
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
  const first: Turn = {
    valid: result.ok && result.normalized.length === 0, normalizedValid: result.ok, normalized: result.normalized, errors: errorLines(result),
    latencyMs: Math.round(performance.now() - started), usage: null, answeredWith: "tool", stopReason: null,
  };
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
    weights: m.weights ?? null, effort: m.effort ?? null, price: m.price ?? null, billing: state.endpoint?.billing ?? null,
    mode: state.mode, schemaFallback: state.mode === "prompt", fallbackReason: state.fallbackReason,
    runs: mine.length, failures: mine.length - answered.length,
    firstTryValid: answered.filter((r) => r.firstTry?.valid).length, firstTryRate: rate(answered.filter((r) => r.firstTry?.valid).length, answered.length),
    normalizedFirstTryValid: answered.filter((r) => r.firstTry?.normalizedValid).length,
    normalizedFirstTryRate: rate(answered.filter((r) => r.firstTry?.normalizedValid).length, answered.length),
    valid: answered.filter((r) => r.valid).length, validRate: rate(answered.filter((r) => r.valid).length, answered.length),
    repaired: answered.filter((r) => r.repaired).length,
    answeredWithText: answered.filter((r) => r.firstTry?.answeredWith === "text").length,
    servedBy: [...new Set(answered.flatMap((r) => [r.firstTry?.servedBy, r.repair?.servedBy]).filter((s): s is string => typeof s === "string"))].sort(),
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

/** The models of an earlier results file that are not run now, with their rows, plus the rows of models that are run now
 * for prompts not run now (a partial rerun replaces only its own prompts). Files from before normalization was scored get
 * its fields: those answers were judged as sent, so normalized equals raw. */
function carryOver(file: string, running: Set<string>, promptsNow: Set<string>): { models: Record<string, unknown>[]; rows: Record<string, unknown>[] } {
  const doc = readJson(file);
  const from = pick(doc, "generatedAt");
  const list = (key: string): unknown[] => {
    const value = pick(doc, key);
    return Array.isArray(value) ? value : [];
  };
  const models = list("models").filter(isObject).filter((m) => typeof m.id === "string" && !running.has(m.id));
  const kept = new Set(models.map((m) => m.id));
  const turn = (t: unknown) => (isObject(t) ? { normalizedValid: t.valid, normalized: [], ...t } : t);
  const rows = list("rows").filter(isObject)
    .filter((r) => kept.has(r.model) || (typeof r.model === "string" && running.has(r.model) && typeof r.prompt === "string" && !promptsNow.has(r.prompt)))
    .map((r) => ({ ...r, firstTry: turn(r.firstTry), repair: turn(r.repair) }));
  return {
    // Summaries written before billing was recorded: a priced model was billed per token, titan is self-hosted.
    models: models.map((m) => ({
      normalizedFirstTryValid: m.firstTryValid, normalizedFirstTryRate: m.firstTryRate, ...m,
      billing: m.billing ?? (typeof m.costUsd === "number" ? "api" : m.provider === "openai-compatible" ? "self-hosted" : null),
      carriedFrom: m.carriedFrom ?? from,
    })),
    rows,
  };
}

/** A carried row in the shape this script writes; summaries read only these fields. */
function isRow(r: Record<string, unknown>): r is Record<string, unknown> & Row {
  return typeof r.model === "string" && typeof r.prompt === "string" && typeof r.valid === "boolean" && typeof r.repaired === "boolean"
    && Array.isArray(r.components) && (r.firstTry === null || isObject(r.firstTry));
}

/** A row without the raw answer excerpts, for the published copy. */
function withoutRaw(row: Row | Record<string, unknown>): Record<string, unknown> {
  const strip = (t: unknown) => (isObject(t) ? Object.fromEntries(Object.entries(t).filter(([k]) => k !== "raw")) : t);
  return { ...row, firstTry: strip(row.firstTry), repair: strip(row.repair) };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const date = new Date().toISOString().slice(0, 10);
  const name = args.dryRun ? `${date}-dry-run` : date;
  const resultsDir = join(HERE, "results");
  const ctx: Context = { surfaceDir: join(resultsDir, name, "surfaces"), budgets: args.budgets, spent: new Map() };

  const { checked, endpoints, models: allModels } = loadModels();
  const allPrompts: BenchPrompt[] = args.dryRun
    ? SCENARIOS.map((s) => ({ id: s.id, kind: s.kind, prompt: s.prompt, expect: [...new Set(s.components.map((c) => c.component))] }))
    : loadPrompts();
  let prompts = allPrompts;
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
      // titan keeps the full strict schema: with compactSchema() Qwen3.8 27B did worse (props as JSON text are harder for it).
      states.push({ model, endpoint, key: keys.get(endpoint.name) ?? "", mode: model.encoding ?? (endpoint.provider === "openai-compatible" ? "strict" : "compact"), fallbackReason: null });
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
  // Live runs append each row as it lands, so an interrupted run can be resumed without paying for its answers twice.
  const checkpoint = join(resultsDir, `${name}.partial.jsonl`);
  const done = new Set<string>();
  if (args.resume && existsSync(checkpoint)) {
    const running = new Set(states.map((s) => s.model.id));
    for (const line of readFileSync(checkpoint, "utf8").split("\n").filter(Boolean)) {
      const row: unknown = JSON.parse(line);
      if (!isObject(row) || !isRow(row) || row.failure !== null || !running.has(row.model) || !prompts.some((p) => p.id === row.prompt)) continue;
      rows.push(row);
      done.add(`${row.model}|${row.prompt}`);
      const endpoint = states.find((s) => s.model.id === row.model)?.endpoint?.name ?? "";
      ctx.spent.set(endpoint, (ctx.spent.get(endpoint) ?? 0) + (row.usage?.costUsd ?? 0));
    }
    console.log(`Resuming: ${done.size} answered rows from ${checkpoint.slice(ROOT.length)}`);
  } else if (!args.dryRun) {
    mkdirSync(resultsDir, { recursive: true });
    writeFileSync(checkpoint, "");
  }
  const log = (row: Row) => {
    rows.push(row);
    if (!args.dryRun) appendFileSync(checkpoint, `${JSON.stringify(row)}\n`);
    const mark = row.failure ? "!" : row.firstTry?.valid ? "✓" : row.valid ? "↻" : "✗";
    const spend = row.usage?.costUsd !== null && row.usage?.costUsd !== undefined ? `, $${row.usage.costUsd.toFixed(4)}` : "";
    console.log(`${mark} ${row.model.padEnd(28)} ${row.prompt.padEnd(26)} ${row.failure ?? `${row.components.length} components, ${row.latencyMs} ms${spend}`}`);
  };
  console.log(`${args.dryRun ? "Dry run: " : ""}${states.length} model(s) × ${prompts.length} prompt(s)${args.dryRun ? "" : `, budget ${[...args.budgets].map(([k, v]) => `${k}=$${v}`).join(", ")}`}`);
  if (args.dryRun) {
    for (const state of states) for (const p of prompts) log(runDry(state, p, ctx));
  } else {
    // One pool per endpoint at its own concurrency. Each model's first prompt runs before the rest, so a model whose API
    // rejects the tool or schema switches mode once, not mid-batch.
    await Promise.all([...endpoints.values()].map(async (endpoint) => {
      // Prompt-major order: models take turns, so a budget stop cuts every model short evenly, not the last one entirely.
      const mine = states.filter((s) => s.endpoint === endpoint);
      const jobs = prompts.flatMap((p) => mine.map((state) => ({ state, p }))).filter((j) => !done.has(`${j.state.model.id}|${j.p.id}`));
      await pool(jobs.filter((j) => j.p === prompts[0]), endpoint.concurrency, async (j) => log(await runLive(j.state, j.p, ctx)));
      await pool(jobs.filter((j) => j.p !== prompts[0]), endpoint.concurrency, async (j) => log(await runLive(j.state, j.p, ctx)));
    }));
  }

  const order = new Map(prompts.map((p, i) => [p.id, i]));
  rows.sort((a, b) => a.model.localeCompare(b.model) || (order.get(a.prompt) ?? 0) - (order.get(b.prompt) ?? 0));
  const carried = args.keep ? carryOver(args.keep, new Set(states.map((s) => s.model.id)), new Set(prompts.map((p) => p.id))) : { models: [], rows: [] };
  // A model run on some prompts now is summarized over all its rows: today's and the carried ones.
  const allRows = [...rows, ...carried.rows.filter(isRow)];
  const prompt = systemPrompt();
  const kitPackage = readJson(join(ROOT, "packages/a2ui-agent/package.json"));
  const a2uiPackage = readJson(join(ROOT, "packages/a2ui/package.json"));
  const results = {
    date, generatedAt: new Date().toISOString(), dryRun: args.dryRun,
    method: {
      summary: args.dryRun
        ? "Dry run: the 24 scripted scenarios, each sent as one answer (createSurface, the data model, every component), scored like a model's answer. No model was called."
        : "Each model answers each prompt once with the kit's system prompt. An invalid answer gets one repair turn with the validator's errors. Every answer is validated with the kit's validator in strict mode (the renderer's own checks).",
      anthropic: `Messages API (anthropic-version ${ANTHROPIC_VERSION}) with native structured outputs: output_config.format json_schema with the kit's compactSchema(), which the API enforces with constrained decoding. Each message is a flat object with every field present and each component's props as JSON text; answers are decoded with fromCompact() and then validated, so a bad prop inside the JSON text still fails. Effort as listed per model, adaptive thinking on (the default), the system prompt cached. The full catalog schema cannot be used here: Anthropic's structured outputs allow no recursive definitions and at most 24 optional and 16 union-typed parameters. Cost is computed from the API's usage at the listed prices.`,
      openaiCompatible: "Chat completions on titan (GPUStack over vLLM 0.33, one GPU box, concurrency 2) with response_format json_schema strictSchema({ descriptions: false }), which vLLM is asked to enforce with constrained decoding; thinking off (chat_template_kwargs.enable_thinking false); answers decoded with fromStrict(). Self-hosted: no per-token cost. With compactSchema() instead, Qwen3.8 27B scored 16/40 first try and 28/40 after repair, so titan uses the full strict schema.",
      openaiCodex: "GPT models through a ChatGPT subscription login (omp's openai-codex OAuth token) on the Codex Responses backend, the way omp calls it, at concurrency 2: structured outputs with text.format json_schema compactSchema() (strict), effort as listed, decoded with fromCompact(). Billed by the subscription, so no cost is recorded (billing: subscription). Latency is the subscription backend's, including its queueing, not the public API's.",
      google: "Gemini API (generativelanguage.googleapis.com v1beta generateContent) with responseMimeType application/json and responseJsonSchema compactSchema(), thinkingLevel as listed per model, concurrency 4, decoded with fromCompact(). Cost is computed from usageMetadata (thinking tokens at the output price) at the listed prices.",
      cerebras: "Cerebras API (api.cerebras.ai, OpenAI-compatible chat completions, concurrency 2) with response_format json_schema compactSchema(), decoded with fromCompact(); gpt-oss-120b at reasoning_effort medium, Qwen3.8 27B with its default thinking. Cerebras rejects the full strict schema (more than 500 object properties, recursive definitions), so both use the compact one. Qwen3.8 27B here is the unquantized counterpart of titan's INT4 model. Cost is computed from the API's usage at the listed prices.",
      openrouter: "OpenRouter (openrouter.ai, OpenAI-compatible chat completions, concurrency 8) for open-weight models, a family with no direct route here, with provider.require_parameters so only providers that honor response_format serve the request, and response_format json_schema compactSchema() (a 4-prompt smoke found it at least as good as strictSchema() for every model tried), decoded with fromCompact(). The provider that served each answer is recorded. Cost is OpenRouter's reported usage.cost.",
      context: BENCH_CONTEXT,
      firstTry: "valid on the first answer, exactly as sent",
      normalizedFirstTry: "valid on the first answer once the validator unwrapped a messages field sent as JSON text instead of an array (a known way large tool arguments arrive); such answers need no repair turn",
      valid: "valid after at most one repair turn", latency: "of the first answer",
      coverage: "distinct catalog components in the model's valid answers", expectHit: "share of the prompt's expected components the answer used",
      carriedOver: carried.models.length ? `Results for ${carried.models.map((m) => pick(m, "id")).join(", ")} come from an earlier run (${args.keep ? JSON.stringify(pick(readJson(args.keep), "generatedAt")) : ""}) and were not rerun.` : null,
      modelsChecked: checked, maxTokens: MAX_TOKENS,
    },
    versions: {
      kit: pick(kitPackage, "version"), a2ui: pick(a2uiPackage, "version"), catalogId, protocol: "1.0", node: process.version,
      systemPromptTokens: Math.round(prompt.length / 4), compactSchemaBytes: JSON.stringify(COMPACT_SCHEMA).length,
      toolSchemaBytes: JSON.stringify(TOOL.input_schema).length, strictSchemaBytes: JSON.stringify(STRICT_SCHEMA).length,
    },
    // With carried results the file covers every prompt, not only the ones run now.
    kinds: [...new Set((args.keep ? allPrompts : prompts).map((p) => p.kind))],
    prompts: (args.keep ? allPrompts : prompts).map((p) => ({ id: p.id, kind: p.kind, prompt: p.prompt, expect: p.expect ?? [] })),
    models: [...states.map((s) => summarize(s, allRows)), ...carried.models],
    // Every answer in the file, carried ones included; the console line below reports this run's spend alone.
    totalCostUsd: round(allRows.reduce((total, r) => total + (r.usage?.costUsd ?? 0), 0), 4),
    rows: [...rows, ...carried.rows],
  };
  mkdirSync(resultsDir, { recursive: true });
  const file = join(resultsDir, `${name}.json`);
  writeFileSync(file, maskSecrets(`${JSON.stringify(results, null, 2)}\n`));
  // Every row is in the results now; the checkpoint would only offer them to a later --resume by mistake.
  if (!args.dryRun) rmSync(checkpoint, { force: true });
  console.log(`\nWrote ${file.slice(ROOT.length)}`);
  const full = !args.dryRun && !args.models && !args.prompts && !args.limit;
  if (args.publish || full) {
    const site = join(ROOT, "site/public/a2ui/bench/results.json");
    mkdirSync(dirname(site), { recursive: true });
    const published = { ...results, rows: results.rows.map(withoutRaw) };
    writeFileSync(site, maskSecrets(`${JSON.stringify(published, null, 2)}\n`));
    console.log(`Wrote ${site.slice(ROOT.length)}`);
  }
  for (const state of states) {
    const s = summarize(state, allRows);
    console.log(`${s.id}: ${s.valid}/${s.runs - s.failures} valid (${s.firstTryValid} first try as sent, ${s.normalizedFirstTryValid} after normalization, ${s.repaired} repaired), mean ${s.meanLatencyMs} ms, coverage ${s.coverage.used}/${s.coverage.of}${s.costUsd === null ? "" : `, $${s.costUsd}`}${s.provider === "anthropic" && s.mode !== "compact" ? `, mode ${s.mode}` : ""}${s.failures ? `, ${s.failures} failed` : ""}`);
  }
  if (carried.models.length) console.log(`Carried over from ${args.keep}: ${carried.models.map((m) => pick(m, "id")).join(", ")}`);
  console.log(`Recorded cost of this run: $${round(rows.reduce((total, r) => total + (r.usage?.costUsd ?? 0), 0), 4)}; all answers in the file: $${results.totalCostUsd}`);
}

await main();
