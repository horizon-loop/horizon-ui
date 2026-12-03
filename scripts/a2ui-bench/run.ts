/* The HorizonUI A2UI benchmark: how well models write valid HorizonUI surfaces from @horizonloop/a2ui-agent's system prompt
 * and schema. Every model × prompt: the kit's systemPrompt plus the user prompt, with structured outputs through OpenRouter
 * (response_format json_schema, strictSchema()); the answer is decoded and validated strictly with the kit's validator. An
 * invalid answer gets one repair turn with the validator's errors. A model whose providers reject the schema parameter falls
 * back to the schema in the prompt and is flagged. Records first-try and repaired validity, latency, tokens, cost,
 * components used and catalog coverage, and saves every valid surface's messages for screenshots.
 *
 * Usage: npx tsx scripts/a2ui-bench/run.ts [--dry-run] [--models a,b] [--prompts id,id] [--limit N] [--concurrency N] [--publish]
 *   --dry-run      no network: scores the 24 scripted scenarios (site/src/a2ui/live/scenarios.ts) as if a model had answered them
 *   --models       OpenRouter ids from models.json (default: all)
 *   --prompts      prompt ids from prompts.json (default: all)
 *   --limit        the first N prompts only
 *   --publish      also write site/public/a2ui/bench/results.json (implied by a full live run)
 * Keys: OPENROUTER_API_KEY in .env.bench at the repo root (git-ignored). */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  catalogId, componentNames, envelopeSchema, fromStrict, strictSchema, systemPrompt, validate, type Schema, type ValidationResult,
} from "../../packages/a2ui-agent/src/index";
import { SCENARIOS } from "../../site/src/a2ui/live/scenarios";
import { answerMessages } from "./answers";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const HERE = fileURLToPath(new URL(".", import.meta.url));
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const MAX_TOKENS = 24000;
const REQUEST_TIMEOUT_MS = 300_000;
const MAX_RETRIES = 4;
// Providers bill the schema as input tokens and the system prompt already describes every prop: no descriptions.
const STRICT_SCHEMA = strictSchema({ descriptions: false });

interface BenchPrompt { id: string; kind: string; prompt: string; expect?: string[] }
interface BenchModel {
  id: string; label: string; provider: string; tier: string; openWeight: boolean; weights?: string; price?: number[];
  /** "strict" (default): strictSchema() with strict: true. "loose": envelopeSchema() with strict: false. */
  schema?: "strict" | "loose";
  /** Passed to OpenRouter as `reasoning`, e.g. {"effort": "low"}. */
  reasoning?: Record<string, unknown>;
}
type Mode = "strict" | "loose" | "prompt";
interface Usage { inputTokens: number; outputTokens: number; reasoningTokens: number; cachedTokens: number; cost: number }
interface Turn { valid: boolean; errors: string[]; latencyMs: number; usage: Usage | null }
interface Row {
  model: string; prompt: string; kind: string; mode: Mode;
  firstTry: Turn; repair: Turn | null;
  valid: boolean; repaired: boolean; latencyMs: number; usage: Usage | null;
  components: string[]; expectHit: number | null; surface: string | null; failure: string | null;
}

// ---------- inputs ----------

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === "string");
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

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

function loadModels(): { checked: string; models: BenchModel[] } {
  const raw = readJson(join(HERE, "models.json"));
  if (!isObject(raw) || !Array.isArray(raw.models) || typeof raw.checked !== "string") throw new Error("models.json: needs checked and models");
  const models = raw.models.map((m, i): BenchModel => {
    if (!isObject(m) || typeof m.id !== "string" || typeof m.label !== "string" || typeof m.provider !== "string" || typeof m.tier !== "string" || typeof m.openWeight !== "boolean") {
      throw new Error(`models.json models[${i}]: needs id, label, provider, tier, openWeight`);
    }
    return {
      id: m.id, label: m.label, provider: m.provider, tier: m.tier, openWeight: m.openWeight,
      weights: typeof m.weights === "string" ? m.weights : undefined,
      price: Array.isArray(m.price) && m.price.every((n) => typeof n === "number") ? m.price : undefined,
      schema: m.schema === "loose" ? "loose" : "strict",
      reasoning: isObject(m.reasoning) ? m.reasoning : undefined,
    };
  });
  return { checked: raw.checked, models };
}

function loadEnv(): Record<string, string> {
  const file = join(ROOT, ".env.bench");
  if (!existsSync(file)) throw new Error(".env.bench not found at the repo root; it needs OPENROUTER_API_KEY=...");
  const env: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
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
  const number = (name: string) => {
    const v = value(name);
    if (v === undefined) return undefined;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) throw new Error(`${name} needs a positive integer`);
    return n;
  };
  return {
    dryRun: argv.includes("--dry-run"), publish: argv.includes("--publish"),
    models: list("--models"), prompts: list("--prompts"), limit: number("--limit"), concurrency: number("--concurrency") ?? 6,
  };
}

// ---------- scoring (shared by the dry run and live runs) ----------

/** The JSON in a model's reply: the reply itself, a fenced block in it, or the outermost object. */
function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*\n([\s\S]*?)\n?```/);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed;
}

function score(content: string, mode: Mode): ValidationResult {
  if (mode !== "strict") return validate(extractJson(content));
  let messages: unknown[];
  try {
    messages = fromStrict(extractJson(content));
  } catch (error) {
    return { ok: false, errors: [{ message: `The answer does not decode: ${error instanceof Error ? error.message : String(error)}` }], messages: [] };
  }
  return validate(messages);
}

function componentsUsed(messages: unknown[]): string[] {
  const used = new Set<string>();
  for (const m of messages) {
    const list = isObject(m) && isObject(m.updateComponents) && Array.isArray(m.updateComponents.components) ? m.updateComponents.components : [];
    for (const c of list) if (isObject(c) && typeof c.component === "string" && componentNames.includes(c.component)) used.add(c.component);
  }
  return [...used].sort();
}

const errorLines = (result: ValidationResult) => result.errors.slice(0, 12).map((e) => e.message);

function repairPrompt(result: ValidationResult): string {
  return `These messages do not render. The validator found:\n${result.errors.slice(0, 20).map((e) => `- ${e.message}${e.path ? ` (at ${e.path})` : ""}`).join("\n")}\n\nSend the complete corrected answer: every message again, in the same JSON object.`;
}

// ---------- OpenRouter ----------

class SchemaRejected extends Error {}

const pick = (value: unknown, ...path: (string | number)[]): unknown =>
  path.reduce<unknown>((node, key) => (typeof key === "number" ? (Array.isArray(node) ? node[key] : undefined) : isObject(node) ? node[key] : undefined), value);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

function readUsage(body: unknown): Usage | null {
  const usage = pick(body, "usage");
  if (!isObject(usage)) return null;
  return {
    inputTokens: num(usage.prompt_tokens), outputTokens: num(usage.completion_tokens),
    reasoningTokens: num(pick(usage, "completion_tokens_details", "reasoning_tokens")),
    cachedTokens: num(pick(usage, "prompt_tokens_details", "cached_tokens")), cost: num(usage.cost),
  };
}

/** One chat completion with retries on 429 and 5xx. Throws SchemaRejected when the providers refuse the schema. */
async function chat(key: string, model: BenchModel, mode: Mode, messages: { role: string; content: string }[]): Promise<{ content: string; usage: Usage | null; latencyMs: number }> {
  const responseFormat = mode === "prompt" ? undefined : {
    type: "json_schema",
    json_schema: { name: "a2ui_messages", strict: mode === "strict", schema: mode === "strict" ? STRICT_SCHEMA : envelopeSchema() },
  };
  const body = JSON.stringify({
    model: model.id, messages, max_tokens: MAX_TOKENS, usage: { include: true },
    ...(responseFormat ? { response_format: responseFormat, provider: { require_parameters: true } } : {}),
    ...(model.reasoning ? { reasoning: model.reasoning } : {}),
  });
  let lastError = "";
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt) await sleep(Math.min(60_000, 2000 * 2 ** (attempt - 1)) + Math.random() * 1000);
    const started = performance.now();
    let res: Response;
    try {
      res = await fetch(ENDPOINT, {
        method: "POST", body, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": "https://horizonui.dev", "X-Title": "HorizonUI A2UI benchmark" },
      });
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
    // OpenRouter can answer 200 with an error object when the upstream provider fails mid-request.
    const errorCode = num(pick(json, "error", "code")) || (res.ok ? 0 : res.status);
    const errorMessage = String(pick(json, "error", "message") ?? text.slice(0, 300));
    // A 402 about in-flight requests is OpenRouter reserving credit for concurrent calls: it clears as they finish.
    const reserved = errorCode === 402 && /in-flight/i.test(errorMessage);
    if (reserved || errorCode === 429 || errorCode >= 500 || res.status === 429 || res.status >= 500) {
      lastError = `${errorCode || res.status}: ${errorMessage}`;
      const retryAfter = Number(res.headers.get("retry-after"));
      if (retryAfter > 0) await sleep(Math.min(60, retryAfter) * 1000);
      continue;
    }
    if (errorCode) {
      if (responseFormat && [400, 404, 422].includes(errorCode)) throw new SchemaRejected(`${errorCode}: ${errorMessage}`);
      throw new Error(`${errorCode}: ${errorMessage}`);
    }
    const content = pick(json, "choices", 0, "message", "content");
    return { content: typeof content === "string" ? content : "", usage: readUsage(json), latencyMs };
  }
  throw new Error(`gave up after ${MAX_RETRIES + 1} attempts: ${lastError}`);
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
  inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens, reasoningTokens: a.reasoningTokens + b.reasoningTokens,
  cachedTokens: a.cachedTokens + b.cachedTokens, cost: a.cost + b.cost,
});

interface ModelState { model: BenchModel; mode: Mode; fallbackReason: string | null }

function finish(state: ModelState, p: BenchPrompt, mode: Mode, first: Turn, firstResult: ValidationResult, repair: Turn | null, repairResult: ValidationResult | null, surfaceDir: string): Row {
  const final = repairResult ?? firstResult;
  const valid = final.ok;
  let surface: string | null = null;
  if (valid) {
    const file = join(surfaceDir, state.model.id.replace(/[^\w.-]+/g, "_"), `${p.id}.json`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(final.messages, null, 2)}\n`);
    surface = file.slice(ROOT.length);
  }
  const components = componentsUsed(final.messages);
  return {
    model: state.model.id, prompt: p.id, kind: p.kind, mode, firstTry: first, repair, valid, repaired: !first.valid && valid,
    latencyMs: first.latencyMs + (repair?.latencyMs ?? 0), usage: addUsage(first.usage, repair?.usage ?? null),
    components, expectHit: p.expect?.length ? p.expect.filter((c) => components.includes(c)).length / p.expect.length : null,
    surface, failure: null,
  };
}

async function runLive(key: string, state: ModelState, p: BenchPrompt, surfaceDir: string): Promise<Row> {
  const mode = state.mode;
  let system = systemPrompt({ surfaceId: p.id, strict: mode === "strict" });
  if (mode === "prompt") system += `\n\n## Output schema\nYour API cannot constrain the output, so follow this JSON Schema exactly and reply with the JSON object only, no prose or code fences:\n${JSON.stringify(promptSchema())}`;
  const conversation = [{ role: "system", content: system }, { role: "user", content: p.prompt }];
  try {
    const a = await chat(key, state.model, mode, conversation);
    const firstResult = score(a.content, mode);
    const first: Turn = { valid: firstResult.ok, errors: errorLines(firstResult), latencyMs: a.latencyMs, usage: a.usage };
    if (firstResult.ok) return finish(state, p, mode, first, firstResult, null, null, surfaceDir);
    const b = await chat(key, state.model, mode, [...conversation, { role: "assistant", content: a.content }, { role: "user", content: repairPrompt(firstResult) }]);
    const repairResult = score(b.content, mode);
    const repair: Turn = { valid: repairResult.ok, errors: errorLines(repairResult), latencyMs: b.latencyMs, usage: b.usage };
    return finish(state, p, mode, first, firstResult, repair, repairResult, surfaceDir);
  } catch (error) {
    if (error instanceof SchemaRejected && mode !== "prompt") {
      if (state.mode !== "prompt") {
        state.mode = "prompt";
        state.fallbackReason = error.message;
        console.log(`  ! ${state.model.id} rejects the schema parameter (${error.message.slice(0, 160)}); falling back to the schema in the prompt`);
      }
      return runLive(key, state, p, surfaceDir);
    }
    const message = error instanceof Error ? error.message : String(error);
    const none: Turn = { valid: false, errors: [], latencyMs: 0, usage: null };
    return {
      model: state.model.id, prompt: p.id, kind: p.kind, mode, firstTry: none, repair: null, valid: false, repaired: false,
      latencyMs: 0, usage: null, components: [], expectHit: null, surface: null, failure: message,
    };
  }
}

function runDry(state: ModelState, p: BenchPrompt, surfaceDir: string): Row {
  const scenario = SCENARIOS.find((s) => s.id === p.id);
  if (!scenario) throw new Error(`no scenario ${p.id}`);
  const started = performance.now();
  const content = JSON.stringify({ messages: answerMessages(scenario, p.id) });
  const result = score(content, "loose");
  const first: Turn = { valid: result.ok, errors: errorLines(result), latencyMs: Math.round(performance.now() - started), usage: null };
  return finish(state, p, "loose", first, result, null, null, surfaceDir);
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
  const m = state.model;
  return {
    id: m.id, label: m.label, provider: m.provider, tier: m.tier, openWeight: m.openWeight, weights: m.weights ?? null, price: m.price ?? null,
    mode: state.mode, schemaFallback: state.mode === "prompt", fallbackReason: state.fallbackReason,
    runs: mine.length, failures: mine.length - answered.length,
    firstTryValid: answered.filter((r) => r.firstTry.valid).length, firstTryRate: rate(answered.filter((r) => r.firstTry.valid).length, answered.length),
    valid: answered.filter((r) => r.valid).length, validRate: rate(answered.filter((r) => r.valid).length, answered.length),
    repaired: answered.filter((r) => r.repaired).length,
    medianLatencyMs: median(answered.map((r) => r.firstTry.latencyMs)),
    avgInputTokens: answered.length ? Math.round(sum((u) => u.inputTokens) / answered.length) : null,
    avgOutputTokens: answered.length ? Math.round(sum((u) => u.outputTokens) / answered.length) : null,
    costUsd: round(sum((u) => u.cost), 4),
    coverage: { used: used.size, of: componentNames.length, rate: rate(used.size, componentNames.length), components: [...used].sort() },
    expectHit: hits.length ? round(hits.reduce((a, b) => a + b, 0) / hits.length, 3) : null,
  };
}

// ---------- main ----------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const date = new Date().toISOString().slice(0, 10);
  const name = args.dryRun ? `${date}-dry-run` : date;
  const resultsDir = join(HERE, "results");
  const surfaceDir = join(resultsDir, name, "surfaces");

  const { checked, models: allModels } = loadModels();
  let prompts: BenchPrompt[] = args.dryRun
    ? SCENARIOS.map((s) => ({ id: s.id, kind: s.kind, prompt: s.prompt, expect: [...new Set(s.components.map((c) => c.component))] }))
    : loadPrompts();
  if (args.prompts) {
    const unknown = args.prompts.filter((id) => !prompts.some((p) => p.id === id));
    if (unknown.length) throw new Error(`unknown prompt ids: ${unknown.join(", ")}`);
    prompts = prompts.filter((p) => args.prompts?.includes(p.id));
  }
  if (args.limit) prompts = prompts.slice(0, args.limit);

  let models: BenchModel[];
  if (args.dryRun) models = [{ id: "dry-run/scripted-scenarios", label: "Scripted scenarios (dry run)", provider: "HorizonUI", tier: "dry-run", openWeight: false }];
  else {
    const unknown = (args.models ?? []).filter((id) => !allModels.some((m) => m.id === id));
    if (unknown.length) throw new Error(`unknown model ids (see models.json): ${unknown.join(", ")}`);
    models = args.models ? allModels.filter((m) => args.models?.includes(m.id)) : allModels;
  }
  const key = args.dryRun ? "" : loadEnv().OPENROUTER_API_KEY;
  if (!args.dryRun && !key) throw new Error(".env.bench has no OPENROUTER_API_KEY");

  const states: ModelState[] = models.map((model) => ({ model, mode: args.dryRun ? "loose" : model.schema ?? "strict", fallbackReason: null }));
  const rows: Row[] = [];
  const log = (row: Row) => {
    rows.push(row);
    const mark = row.failure ? "!" : row.firstTry.valid ? "✓" : row.valid ? "↻" : "✗";
    console.log(`${mark} ${row.model.padEnd(36)} ${row.prompt.padEnd(26)} ${row.failure ?? `${row.components.length} components, ${row.latencyMs} ms${row.usage ? `, $${row.usage.cost.toFixed(4)}` : ""}`}`);
  };
  console.log(`${args.dryRun ? "Dry run: " : ""}${models.length} model(s) × ${prompts.length} prompt(s)`);
  if (args.dryRun) {
    for (const state of states) for (const p of prompts) log(runDry(state, p, surfaceDir));
  } else {
    // Each model's first prompt runs alone, so a model that rejects the schema switches mode once, not mid-batch.
    const jobs = states.flatMap((state) => prompts.map((p) => ({ state, p })));
    const firsts = jobs.filter((j) => j.p === prompts[0]);
    await pool(firsts, args.concurrency, async (j) => log(await runLive(key, j.state, j.p, surfaceDir)));
    await pool(jobs.filter((j) => j.p !== prompts[0]), args.concurrency, async (j) => log(await runLive(key, j.state, j.p, surfaceDir)));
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
        : "Each model answers each prompt once through OpenRouter with the kit's system prompt and structured outputs (response_format json_schema with strictSchema({ descriptions: false }), strict: true, providers that support it required). The answer is decoded with fromStrict() and validated with the kit's validator in strict mode. An invalid answer gets one repair turn with the validator's errors. Models whose providers reject the schema parameter answer with the schema in the prompt instead and are flagged.",
      firstTry: "valid on the first answer", valid: "valid after at most one repair turn",
      coverage: "distinct catalog components in the model's valid answers", expectHit: "share of the prompt's expected components the answer used",
      modelsChecked: checked, maxTokens: MAX_TOKENS,
    },
    versions: {
      kit: pick(kitPackage, "version"), a2ui: pick(a2uiPackage, "version"), catalogId, protocol: "1.0", node: process.version,
      systemPromptTokens: Math.round(prompt.length / 4), strictSchemaBytes: JSON.stringify(STRICT_SCHEMA).length,
    },
    kinds: [...new Set(prompts.map((p) => p.kind))],
    prompts: prompts.map((p) => ({ id: p.id, kind: p.kind, prompt: p.prompt, expect: p.expect ?? [] })),
    models: states.map((s) => summarize(s, rows)),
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
    writeFileSync(site, `${JSON.stringify(results, null, 2)}\n`);
    console.log(`Wrote ${site.slice(ROOT.length)}`);
  }
  for (const m of results.models) {
    console.log(`${m.id}: ${m.valid}/${m.runs - m.failures} valid (${m.firstTryValid} first try, ${m.repaired} repaired), coverage ${m.coverage.used}/${m.coverage.of}, $${m.costUsd}${m.schemaFallback ? ", schema in prompt" : ""}${m.failures ? `, ${m.failures} failed requests` : ""}`);
  }
}

await main();
