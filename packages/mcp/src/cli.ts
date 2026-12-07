#!/usr/bin/env node
/* The package's one bin, horizonui-mcp: with no command it is the MCP server on stdio (what `npx -y @horizonloop/mcp`
 * runs); `shot` and `validate` are the render and validate_a2ui tools for a terminal or a script. */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { useData } from "./data";
import { parseMessages } from "./messages";
import { Renderer } from "./render";
import { formatReport, resolveRenderTarget } from "./tools";

const USAGE = `horizonui-mcp: HorizonUI for coding agents

Usage:
  horizonui-mcp                        Start the MCP server on stdio (what MCP clients run)
  horizonui-mcp shot <target> [options]
      <target>  a component name (renders its first story) or an A2UI file (.json array or .jsonl)
      --theme light|dark   default light
      --out <file.png>     default <target>-<theme>.png in the current folder
      --width <px>         viewport width in CSS pixels (default: the story's size, else 960; 720 for A2UI)
  horizonui-mcp validate <file|-> [--relaxed]
      Validate A2UI messages (.json array or .jsonl; - reads stdin) against the HorizonUI catalog, strictly unless
      --relaxed, which allows orphans, dangling children and a missing root (a surface streamed in parts) and checks
      the rest as strictly. Exits 1 when a message is rejected.
  horizonui-mcp help`;

const read = (file: string) => readFileSync(file === "-" ? 0 : file, "utf8");

async function shot(args: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { theme: { type: "string", default: "light" }, out: { type: "string" }, width: { type: "string" } },
  });
  const [input] = positionals;
  const theme = values.theme;
  if (!input || positionals.length > 1) throw new Error("shot takes one target: a component name or an A2UI file.");
  if (theme !== "light" && theme !== "dark") throw new Error(`--theme is light or dark, not ${theme}.`);
  const width = values.width === undefined ? undefined : Number(values.width);
  if (width !== undefined && !(Number.isInteger(width) && width > 0)) throw new Error(`--width takes a whole number of pixels, not ${values.width}.`);
  // A .json or .jsonl path (- for stdin) is A2UI; anything else names a component.
  const isFile = /\.jsonl?$/i.test(input) || input === "-";
  useData(JSON.parse(readFileSync(new URL("./data.json", import.meta.url), "utf8")));
  const target = resolveRenderTarget(isFile ? parseMessages(read(input)) : input);
  const renderer = new Renderer();
  try {
    const result = await renderer.shot(target, theme, width);
    const name = "component" in target ? target.component.name : input.replace(/^.*[\\/]/, "").replace(/\.jsonl?$/i, "") || "a2ui";
    const out = resolve(values.out ?? `${name}-${theme}.png`);
    writeFileSync(out, result.png);
    console.log(`${out}: ${result.label}, ${result.width}×${result.height} CSS px, ${result.png.length} bytes`);
    return 0;
  } finally {
    await renderer.close();
  }
}

async function validate(args: string[]): Promise<number> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { relaxed: { type: "boolean", default: false } } });
  const [file] = positionals;
  if (!file || positionals.length > 1) throw new Error("validate takes one file of A2UI messages (- for stdin).");
  const strict = !values.relaxed;
  // Loaded here, not at the top: it bundles the whole renderer (React, HorizonUI), which the server path doesn't need.
  const { validateMessages } = await import("./validate");
  const report = validateMessages(parseMessages(read(file)), strict);
  console.log(formatReport(report, strict));
  return report.problems.length ? 1 : 0;
}

const [command, ...rest] = process.argv.slice(2);
try {
  if (command === undefined || command === "serve") {
    // The server module starts serving when it loads.
    await import("./server");
  } else if (command === "shot") {
    process.exitCode = await shot(rest);
  } else if (command === "validate") {
    process.exitCode = await validate(rest);
  } else if (command === "help" || command === "--help" || command === "-h") {
    console.log(USAGE);
  } else {
    console.error(`Unknown command "${command}".\n\n${USAGE}`);
    process.exitCode = 2;
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}
