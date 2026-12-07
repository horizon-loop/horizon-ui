/* The agent bench: one task on the project settings screen, run by Claude Code (headless, one empty folder per run) with
 * either browser tools or the page's own agent tools. Records tool calls, characters read, time, tokens, cost and
 * correctness. Mirrors UI SDK's harness (vercel-labs/ui, benchmarks/agent/harness/bench.mjs, Apache-2.0).
 *
 *   npm run bench:agent -- --arms horizonui-browser --runs 3 --json scripts/agent-bench/results/baseline.json
 *   npm run bench:agent -- --arms horizonui-browser,uisdk-browser,uisdk-agent --uisdk http://localhost:5410
 *
 * Arms: horizonui-browser, horizonui-agent (needs the bridge on the page), uisdk-browser, uisdk-agent (need `--uisdk`,
 * the URL of UI SDK's own bench app: `pnpm --filter agent-benchmark dev` in a clone of vercel-labs/ui). */
import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { openScreen, type ScreenSpec } from "./browser";
import { isCorrect, type Settings } from "./settings";
import { prompt, system, toolPath } from "./task";

const root = path.join(import.meta.dirname, "..", "..");

const { values: flags } = parseArgs({
  options: {
    arms: { type: "string", default: "horizonui-browser" },
    model: { type: "string", default: "sonnet" },
    runs: { type: "string", default: "1" },
    headless: { type: "boolean", default: false },
    width: { type: "string", default: "480" },
    out: { type: "string" },
    json: { type: "string" },
    app: { type: "string" },
    uisdk: { type: "string" },
  },
});

interface Arm { id: string; library: string; tools: "browser" | "agent"; spec: (app: string) => ScreenSpec }

const horizon = (agent: boolean) => (app: string): ScreenSpec => ({
  // Guards off, like UI SDK's bench screen: the task itself tells the agent to confirm the removal.
  url: `${app}/?section=screens-agent-bench${agent ? "&agent=noguards" : ""}`,
  ready: '[data-ready="true"]',
  saves: "__benchSave",
  agent: { bridge: "__horizonAgent", tools: "__horizonAgentTools" },
});
const uisdk = (agent: boolean) => (): ScreenSpec => {
  if (!flags.uisdk) throw new Error("The uisdk arms need --uisdk <url of UI SDK's bench app>.");
  return {
    url: `${flags.uisdk}/?screen=react-ui-sdk${agent ? "&agent" : ""}`,
    ready: "body[data-mounted]",
    saves: "__saved",
    agent: { bridge: "__agent", tools: "__agentTools" },
  };
};

const ARMS: Arm[] = [
  { id: "horizonui-browser", library: "HorizonUI", tools: "browser", spec: horizon(false) },
  { id: "horizonui-agent", library: "HorizonUI", tools: "agent", spec: horizon(true) },
  { id: "uisdk-browser", library: "ui-sdk", tools: "browser", spec: uisdk(false) },
  { id: "uisdk-agent", library: "ui-sdk", tools: "agent", spec: uisdk(true) },
];

const arms = flags.arms.split(",").map((id) => {
  const arm = ARMS.find((a) => a.id === id.trim());
  if (!arm) {
    console.error(`Unknown arm ${id}. Arms: ${ARMS.map((a) => a.id).join(", ")}.`);
    process.exit(1);
  }
  return arm;
});
const runs = Number(flags.runs);
const out = flags.out ?? mkdtempSync(path.join(tmpdir(), "horizonui-agent-bench-"));
const width = Number(flags.width);
const token = randomUUID();
const children: ChildProcess[] = [];
const stop = () => children.forEach((child) => child.kill());
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => { stop(); process.exit(0); });

/** Runs a command and resolves with its stdout, or null when it could not start. */
async function run(command: string, args: string[], options: SpawnOptions): Promise<string | null> {
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], ...options });
  children.push(child);
  let output = "";
  child.stdout?.on("data", (chunk) => (output += chunk));
  try {
    await once(child, "close");
    return output;
  } catch {
    return null;
  }
}

interface ClaudeResult {
  missing?: boolean; is_error?: boolean; result?: string; total_cost_usd?: number;
  usage?: { input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; output_tokens?: number };
}

async function claude(args: string[], options: SpawnOptions = {}): Promise<ClaudeResult> {
  const output = await run("claude", [...args, "--output-format", "json", "--model", flags.model], options);
  if (output === null) return { missing: true };
  try {
    return JSON.parse(output) as ClaudeResult;
  } catch {
    return { is_error: true, result: output };
  }
}

const reachable = (url: string) => fetch(url).then(() => true, () => false);

/** The playground, on `--app` or a dev server of our own. */
async function appUrl() {
  if (flags.app) return flags.app;
  let port = 5420;
  while (await reachable(`http://localhost:${port}`)) port++;
  run("npx", ["vite", "--config", "playground/vite.config.ts", "--port", String(port), "--strictPort"], { cwd: root });
  for (let tries = 0; tries < 120; tries++) {
    if (await reachable(`http://localhost:${port}`)) return `http://localhost:${port}`;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("The playground didn't start.");
}

interface Row { arm: string; library: string; tools: string; calls: number; chars: number; seconds: number; tokens: number; cost: number; correct: boolean | string; message?: string }

// Every run gets the same short system prompt and only Bash, limited to the one command, in an empty folder, so the
// numbers compare the tools and nothing else.
async function operate(arm: Arm, index: number, round: number, app: string): Promise<Row> {
  const port = 5600 + index;
  const screen = await openScreen({
    spec: arm.spec(app), tools: arm.tools, port, token,
    dir: path.join(out, `${round}`, arm.id), headed: !flags.headless, x: index * width, width,
  });
  const started = Date.now();
  const result = await claude(
    ["-p", prompt({ port, tools: screen.tools }), "--system-prompt", system, "--tools", "Bash", "--disable-slash-commands",
      "--strict-mcp-config", "--no-session-persistence", "--allowedTools", `Bash(node ${toolPath}:*)`],
    { cwd: mkdtempSync(path.join(tmpdir(), "horizonui-agent-bench-cwd-")), env: { ...process.env, AGENT_BENCHMARK_TOKEN: token } },
  );
  const usage = result.usage ?? {};
  const row: Row = {
    arm: arm.id,
    library: arm.library,
    tools: arm.tools,
    calls: screen.stats.calls,
    chars: screen.stats.chars,
    seconds: (Date.now() - started) / 1000,
    tokens: (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.output_tokens ?? 0),
    cost: result.total_cost_usd ?? 0,
    correct: screen.stats.done && isCorrect(screen.stats.saved as Settings[]),
    message: result.result ?? "",
  };
  await screen.close();
  return row;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

function table(rows: Row[]) {
  const columns: [string, (row: Row) => string | number][] = [
    ["Library", (row) => row.library],
    ["Tools", (row) => row.tools],
    ["Tool calls", (row) => row.calls],
    ["Text read", (row) => `${(row.chars / 1000).toFixed(1)}k`],
    ["Time", (row) => `${row.seconds.toFixed(0)} s`],
    ["Tokens", (row) => `${(row.tokens / 1000).toFixed(1)}k`],
    ["Cost", (row) => `$${row.cost.toFixed(3)}`],
    ["Correct", (row) => (typeof row.correct === "string" ? row.correct : row.correct ? "yes" : "no")],
  ];
  const cells = [columns.map(([title]) => title), ...rows.map((row) => columns.map(([, show]) => String(show(row))))];
  const widths = columns.map((_, index) => Math.max(...cells.map((line) => line[index].length)));
  return cells.map((line) => line.map((cell, index) => cell.padEnd(widths[index])).join("  ")).join("\n");
}

console.log(`${arms.length} arm(s) × ${runs} run(s) = ${arms.length * runs} Claude Code run(s), model ${flags.model}.`);
const check = await claude(["-p", "Reply with ok.", "--no-session-persistence"]);
if (check.missing) {
  console.error("The Claude Code CLI isn't installed: https://claude.com/claude-code");
  process.exit(1);
}
if (check.is_error) {
  console.error(`Claude Code can't run: ${check.result}`);
  process.exit(1);
}

const app = await appUrl();
const rounds: Row[][] = [];
for (let round = 1; round <= runs; round++) {
  const rows = await Promise.all(arms.map((arm, index) => operate(arm, index, round, app)));
  rounds.push(rows);
  console.log(`\nRun ${round}, ${flags.model}\n`);
  console.log(table(rows));
}

const medians: Row[] = arms.map((arm, index) => {
  const all = rounds.map((rows) => rows[index]);
  const of = (key: "calls" | "chars" | "seconds" | "tokens" | "cost") => median(all.map((row) => row[key]));
  return {
    arm: arm.id, library: arm.library, tools: arm.tools,
    calls: of("calls"), chars: of("chars"), seconds: of("seconds"), tokens: of("tokens"), cost: of("cost"),
    correct: `${all.filter((row) => row.correct).length}/${all.length}`,
  };
});
if (rounds.length > 1) {
  console.log(`\nMedian of ${rounds.length} runs\n`);
  console.log(table(medians));
}
const results = { date: new Date().toISOString().slice(0, 10), model: flags.model, runs, rounds, medians };
writeFileSync(path.join(out, "results.json"), JSON.stringify(results, null, 2));
if (flags.json) {
  mkdirSync(path.dirname(flags.json), { recursive: true });
  writeFileSync(flags.json, `${JSON.stringify(results, null, 2)}\n`);
}
console.log(`\nResults and every tool call: ${out}`);
stop();
process.exit(0);
