/* The benchmark's published results (site/public/a2ui/bench/results.json, written by scripts/a2ui-bench/run.ts) as the
 * page reads them, and every number the page derives from them: the headline, the failure buckets, coverage. */

export interface Usage { inputTokens: number; outputTokens: number; costUsd?: number | null }
export interface Attempt { valid: boolean; errors: string[]; latencyMs: number; usage?: Usage; stopReason?: string }
export interface Row {
  model: string;
  prompt: string;
  kind: string;
  mode: string;
  firstTry: Attempt;
  repair: Attempt | null;
  valid: boolean;
  repaired: boolean;
  latencyMs: number;
  usage?: Usage;
  components?: string[];
  expectHit?: number;
  /** Repo-relative path of the final answer's A2UI messages, for valid answers. */
  surface?: string | null;
}
export interface Prompt { id: string; kind: string; prompt: string; expect?: string[] }
export interface ModelResult {
  id: string;
  label: string;
  provider: string;
  endpoint?: string;
  weights?: string | null;
  billing?: "api" | "subscription" | "self-hosted";
  /** The upstream providers that served this model's answers, when a router reports them. */
  servedBy?: string[];
  tier: string;
  openWeight: boolean;
  mode: string;
  schemaFallback: boolean;
  runs: number;
  firstTryValid: number;
  firstTryRate: number;
  valid: number;
  validRate: number;
  medianLatencyMs: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  costUsd: number | null;
  coverage: { used: number; of: number; rate: number };
  expectHit: number;
}
export interface Results {
  date: string;
  dryRun: boolean;
  method: { summary: string; anthropic?: string; openaiCodex?: string; openaiCompatible?: string; google?: string; cerebras?: string; openrouter?: string };
  versions: { kit: string; protocol: string; systemPromptTokens: number; compactSchemaBytes?: number; strictSchemaBytes?: number };
  kinds: string[];
  prompts: Prompt[];
  models: ModelResult[];
  totalCostUsd?: number;
  rows: Row[];
}

/** results.json is our own file, published with the site; check the fields the page reads before trusting it. */
export function isResults(v: unknown): v is Results {
  return typeof v === "object" && v !== null && "models" in v && Array.isArray(v.models) && "rows" in v && Array.isArray(v.rows)
    && "kinds" in v && Array.isArray(v.kinds) && "prompts" in v && Array.isArray(v.prompts);
}

/** Qwen3.8 27B INT4 on titan with the compact schema instead of the full strict one: a second run on 2026-12-03, same
 * prompts and harness (its summary was kept beside results.json, not in it). The published row is the strict run. */
export const TITAN_COMPACT = { firstTry: 16, valid: 28, runs: 40, medianLatencyMs: 10495 };

/* ---------- formatting ---------- */
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const secs = (ms: number) => `${ms < 10_000 ? (ms / 1000).toFixed(1) : Math.round(ms / 1000)} s`;
export const kTok = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
export const usd = (n: number) => (n === 0 ? "free" : n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(n < 1 ? 3 : 2)}`);
export const humanize = (id: string) => id.replace(/-/g, " ");

/* ---------- routes: where a model ran and how it was paid for ---------- */
export type Route = "lab" | "subscription" | "openrouter" | "cerebras" | "self";
export const ROUTES: { id: Route; label: string; color: string }[] = [
  { id: "lab", label: "Lab API", color: "var(--color-hz-cat-1)" },
  { id: "subscription", label: "Subscription", color: "var(--color-hz-cat-2)" },
  { id: "openrouter", label: "Open weights · OpenRouter", color: "var(--color-hz-cat-6)" },
  { id: "cerebras", label: "Open weights · Cerebras", color: "var(--color-hz-cat-7)" },
  { id: "self", label: "Self-hosted", color: "var(--color-hz-cat-4)" },
];
export const route = (m: ModelResult): Route =>
  m.billing === "subscription" ? "subscription" : m.billing === "self-hosted" || m.endpoint === "titan" ? "self"
    : m.endpoint === "cerebras" ? "cerebras" : m.endpoint === "openrouter" ? "openrouter" : "lab";
export const routeColor = (m: ModelResult) => ROUTES.find((r) => r.id === route(m))!.color;

/** Where a model ran, in a few words: the caption under its name. */
export const short = (m: ModelResult) =>
  m.provider === "anthropic" ? "Anthropic API" : m.provider === "openai-codex" ? "ChatGPT subscription" : m.provider === "google" ? "Gemini API"
    : m.endpoint === "cerebras" ? "Cerebras API" : m.endpoint === "openrouter" ? "OpenRouter" : m.endpoint === "titan" ? "self-hosted, INT4" : m.provider;

/** Where a model ran, in readers' words: the lab's API, or our own GPU box for open-weight models. */
export const where = (m: ModelResult) =>
  m.provider === "anthropic" ? "Anthropic API"
    : m.provider === "openai-codex" ? "OpenAI, through a ChatGPT subscription"
      : m.provider === "google" ? "Google Gemini API"
        : m.endpoint === "cerebras" ? `${m.weights ?? "open weights"} · Cerebras API`
          : m.endpoint === "openrouter" ? `${m.weights ? `${m.weights} · ` : ""}through OpenRouter${servedBy(m.servedBy)}`
            : m.endpoint === "titan" ? `${m.weights ?? "open weights"} · self-hosted (vLLM, 2× RTX 3090)` : m.provider;
/** OpenRouter spreads a model over many providers; name the first few. */
const servedBy = (list: string[] | undefined) =>
  !list?.length ? "" : ` (${list.slice(0, 3).join(", ")}${list.length > 3 ? ` +${list.length - 3} more` : ""})`;

/** Dollars per valid answer, for models with a per-token price. */
export const costPerValid = (m: ModelResult) => (m.billing === "api" && m.costUsd !== null && m.valid ? m.costUsd / m.valid : null);

/** Best first: valid after repair, then valid on the first try. */
export const ranked = (models: ModelResult[]) =>
  [...models].sort((a, b) => b.validRate - a.validRate || b.firstTryRate - a.firstTryRate || a.medianLatencyMs - b.medianLatencyMs);

/* ---------- why first tries fail ---------- */
export type Bucket = "cut" | "json" | "component" | "prop" | "binding" | "other";
/** Each invalid first try lands in the first bucket whose pattern matches any of its errors, in this order. */
export const BUCKETS: { id: Bucket; label: string; color: string; rx?: RegExp }[] = [
  { id: "cut", label: "Cut off, no answer", color: "var(--color-hz-cat-5)", rx: /no answer|stop reason length/i },
  { id: "json", label: "Broken JSON", color: "var(--color-hz-cat-3)", rx: /does not decode|is not JSON|unexpected (token|end|non-whitespace)|unterminated/i },
  { id: "binding", label: "Data binding", color: "var(--color-hz-cat-7)", rx: /bound data|binding|data model/i },
  { id: "component", label: "Missing or dangling component", color: "var(--color-hz-cat-2)",
    rx: /no components|non-existent component|dangling|not reachable|orphan|must contain at least|expected ids|unknown component|not in the catalog/i },
  { id: "prop", label: "Wrong prop or value", color: "var(--color-hz-cat-4)", rx: /is not a prop|expected .*received|invalid enum|invalid value|expected array|required/i },
  { id: "other", label: "Other", color: "var(--color-hz-cat-8)" },
];
export function bucket(errors: string[]): Bucket {
  const text = errors.join("\n");
  return BUCKETS.find((b) => !b.rx || b.rx.test(text))!.id;
}

/* ---------- everything the page states ---------- */
/** Everything the page states, derived once from the results. */
export interface Summary {
  /** Best first (see `ranked`). */
  models: ModelResult[];
  firstTry: number;
  valid: number;
  /** Invalid first tries, and how many of them one repair turn made valid. */
  failed: number;
  fixed: number;
  perfectFirst: ModelResult[];
  allValid: ModelResult[];
  /** The model with every answer valid at the lowest price per answer. */
  cheapest?: ModelResult;
  /** The self-hosted model, and the same weights on Cerebras. */
  titan?: ModelResult;
  cerebrasTwin?: ModelResult;
  failures: Map<string, Record<Bucket, number>>;
  bucketTotals: Record<Bucket, number>;
  /** Share valid after repair for a model (null: the whole field) and a kind. */
  byKind: (model: string | null, kind: string) => number;
  topComponents: [string, number][];
  componentsUsed: number;
  catalogSize: number;
}

export function summarize(d: Results): Summary {
  const models = ranked(d.models);
  const rows = d.rows;
  const firstTry = rows.filter((r) => r.firstTry.valid).length;
  const valid = rows.filter((r) => r.valid).length;
  const failed = rows.length - firstTry;
  const fixed = rows.filter((r) => r.valid && !r.firstTry.valid).length;
  const perfectFirst = models.filter((m) => m.firstTryValid === m.runs);
  const allValid = models.filter((m) => m.valid === m.runs);
  const cheapest = models.filter((m) => m.valid === m.runs && costPerValid(m) !== null)
    .sort((a, b) => costPerValid(a)! - costPerValid(b)!)[0] as ModelResult | undefined;
  const titan = models.find((m) => m.endpoint === "titan");
  const cerebrasTwin = titan && models.find((m) => m.endpoint === "cerebras" && m.weights === titan.weights);

  // Invalid first tries by bucket, per model.
  const failures = new Map<string, Record<Bucket, number>>();
  for (const m of models) failures.set(m.id, { cut: 0, json: 0, component: 0, prop: 0, binding: 0, other: 0 });
  for (const r of rows) if (!r.firstTry.valid) failures.get(r.model)![bucket(r.firstTry.errors)]++;
  const bucketTotals = Object.fromEntries(BUCKETS.map((b) => [b.id, [...failures.values()].reduce((s, f) => s + f[b.id], 0)])) as Record<Bucket, number>;

  // Share valid after repair, per model and kind; the field's row last.
  const byKind = (model: string | null, kind: string) => {
    const list = rows.filter((r) => (model === null || r.model === model) && r.kind === kind);
    return list.length ? list.filter((r) => r.valid).length / list.length : 0;
  };

  // How many valid answers use each component (once per answer).
  const uses = new Map<string, number>();
  for (const r of rows) if (r.valid) for (const c of new Set(r.components ?? [])) uses.set(c, (uses.get(c) ?? 0) + 1);
  const topComponents = [...uses].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 15);
  const catalogSize = models[0]?.coverage.of ?? 0;

  return {
    models, firstTry, valid, failed, fixed, perfectFirst, allValid, cheapest, titan, cerebrasTwin,
    failures, bucketTotals, byKind, topComponents, componentsUsed: uses.size, catalogSize,
  };
}

/** "A", "A and B", "A, B and C". */
export const names = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);

/** The URL the page fetches a row's rendered answer from (site/vite.config.ts serves and emits it): the path after
 * `surfaces/`, under the page's own `surfaces/`. */
export const surfaceUrl = (surface: string) => {
  const i = surface.lastIndexOf("/surfaces/");
  return i < 0 ? null : surface.slice(i + 1);
};
