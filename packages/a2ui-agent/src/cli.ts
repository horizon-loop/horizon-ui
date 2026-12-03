#!/usr/bin/env node
/* a2ui-agent: the kit from a shell. validate <file|->, prompt [--components A,B], schema [--strict|--compact] [--components A,B]. */
import { readFileSync } from "node:fs";
import { compactSchema } from "./compact";
import { messageSchema, strictSchema } from "./schema";
import { systemPrompt } from "./prompt";
import { validate } from "./validate";

const USAGE = `Usage:
  a2ui-agent validate <file|-> [--relaxed] [--json]   Check A2UI messages (JSON array, {"messages": [...]} or JSONL)
  a2ui-agent prompt [--components A,B] [--surface-id ID]   Print the system prompt
  a2ui-agent schema [--strict|--compact] [--components A,B]   Print the JSON Schema`;

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const value = args[i + 1];
  if (!value || value.startsWith("--")) throw new Error(`${name} needs a value`);
  return value;
}

function main(args: string[]): number {
  const [command, ...rest] = args;
  const components = option(rest, "--components")?.split(",").map((s) => s.trim()).filter(Boolean);
  switch (command) {
    case "validate": {
      const file = rest.find((a) => !a.startsWith("--"));
      if (!file) throw new Error("validate needs a file, or - for stdin");
      const result = validate(readFileSync(file === "-" ? 0 : file, "utf8"), { strict: !rest.includes("--relaxed") });
      if (rest.includes("--json")) console.log(JSON.stringify({ ok: result.ok, errors: result.errors, normalized: result.normalized }, null, 2));
      else if (result.ok) console.log(`✓ ${result.messages.length} messages are valid${result.normalized.length ? ` after normalization (${result.normalized.join("; ")})` : ""}`);
      else {
        console.error(`✗ ${result.errors.length} problem(s):`);
        for (const e of result.errors) console.error(`- ${e.message}${e.path ? `  (at ${e.path})` : ""}`);
      }
      return result.ok ? 0 : 1;
    }
    case "prompt":
      console.log(systemPrompt({ components, surfaceId: option(rest, "--surface-id") }));
      return 0;
    case "schema":
      console.log(JSON.stringify(rest.includes("--strict") ? strictSchema({ components }) : rest.includes("--compact") ? compactSchema({ components }) : messageSchema({ components }), null, 2));
      return 0;
    default:
      console.error(USAGE);
      return command === "--help" || command === "-h" ? 0 : 2;
  }
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
