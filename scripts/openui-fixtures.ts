/* HorizonUI's OpenUI Lang conformance fixtures, the language-neutral suite every HorizonUI OpenUI client runs: the nine
 * A2UI fixture streams (a2ui/fixtures, a2ui/parity/fixtures) as OpenUI Lang programs (scripts/openui-convert.ts), laid out
 * as OpenUI spec 1.0 lays out its own cases (language.md, Appendix B), so any Appendix B runner reads them:
 *
 *   openui/fixtures/library.json                     openui/library.json: the library every case parses with
 *   openui/fixtures/program/NNN-<fixture>/           input.oui, expected.json
 *   openui/fixtures/streaming/NNN-<fixture>-<cut>/   chunks.json (the same program cut per line, mid-string or
 *                                                    mid-bracket), expected.json
 *
 * expected.json is lang-core's result (scripts/openui-conformance.ts); a streamed case's equals its program's, as spec
 * section 4 requires, or generation fails.
 *
 *   npm run openui:fixtures              write openui/fixtures
 *   npm run openui:fixtures -- --check   fail while it is stale (tests/openui runs the same check) */
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { answerProgram, surfaceOf } from "./openui-convert";
import { canonical, libraryOf, parseProgram, parseStream } from "./openui-conformance";
import { renderSpec } from "./openui-spec";

export const FIXTURES_DIR = "openui/fixtures";
const SOURCES = ["a2ui/fixtures", "a2ui/parity/fixtures"];

/** Where a chunk boundary falls. Each joins back to the whole program. */
const CUTS: Record<string, { what: string; cut: (text: string) => string[] }> = {
  lines: { what: "one chunk per line", cut: (text) => text.split(/(?<=\n)/) },
  "mid-string": { what: "each line cut in the middle of its first string literal", cut: (text) => text.split(/(?<=\n)/).flatMap(midString) },
  "mid-bracket": { what: "each line cut after every opening bracket", cut: (text) => text.split(/(?<=\n)/).flatMap(midBracket) },
};

/** Each `"` that opens or closes a string literal in a line, by index (escapes inside strings skipped). */
function quotes(line: string): number[] {
  const at: number[] = [];
  for (let i = 0, inString = false; i < line.length; i++) {
    if (inString && line[i] === "\\") i++;
    else if (line[i] === '"') {
      at.push(i);
      inString = !inString;
    }
  }
  return at;
}

function midString(line: string): string[] {
  const [open, close] = quotes(line);
  if (open === undefined || close === undefined || close - open < 3) return [line];
  let cut = open + 1 + Math.floor((close - open - 1) / 2);
  // Not between a backslash and the character it escapes.
  while (cut > open + 1 && line[cut - 1] === "\\") cut--;
  return [line.slice(0, cut), line.slice(cut)];
}

function midBracket(line: string): string[] {
  const at = quotes(line);
  const inString = (i: number) => at.filter((q) => q < i).length % 2 === 1;
  const pieces: string[] = [];
  let start = 0;
  for (let i = 0; i < line.length; i++) {
    if ((line[i] === "(" || line[i] === "[") && !inString(i)) {
      pieces.push(line.slice(start, i + 1));
      start = i + 1;
    }
  }
  pieces.push(line.slice(start));
  return pieces.filter(Boolean);
}

const sources = () => SOURCES.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => join(dir, f)));
const pad = (n: number) => String(n).padStart(3, "0");
const jsonFile = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

/** Every file of openui/fixtures, by path under it. */
export function buildFixtures(): Map<string, string> {
  const files = new Map<string, string>();
  const spec = renderSpec();
  const lib = libraryOf(spec);
  files.set("library.json", spec);
  const programRows: string[] = [];
  const streamRows: string[] = [];
  let streamed = 0;
  sources().forEach((source, i) => {
    const name = source.slice(source.lastIndexOf("/") + 1, -".json".length);
    const text = answerProgram(surfaceOf(name, JSON.parse(readFileSync(source, "utf8"))));
    const expected = canonical(lib, parseProgram(lib, text));
    const id = `${pad(i + 1)}-${name}`;
    files.set(`program/${id}/input.oui`, text);
    files.set(`program/${id}/expected.json`, jsonFile(expected));
    programRows.push(`| \`${id}\` | \`${source}\` |`);
    for (const [cut, { what, cut: split }] of Object.entries(CUTS)) {
      const chunks = split(text);
      if (chunks.join("") !== text) throw new Error(`${name}: the ${cut} chunks do not join back to the program`);
      const result = canonical(lib, parseStream(lib, chunks));
      if (!isDeepStrictEqual(result, expected)) throw new Error(`${name}: streamed ${cut} differs from the batch parse\n${JSON.stringify(result)}\n${JSON.stringify(expected)}`);
      const sid = `${pad(++streamed)}-${name}-${cut}`;
      files.set(`streaming/${sid}/chunks.json`, jsonFile(chunks));
      files.set(`streaming/${sid}/expected.json`, jsonFile(expected));
      streamRows.push(`| \`${sid}\` | \`${id}\` in ${chunks.length} chunks, ${what} |`);
    }
  });
  files.set("program/README.md", [
    "# program",
    "",
    "Each A2UI fixture as an OpenUI Lang program, parsed whole. Generated by `npm run openui:fixtures`; do not edit.",
    "",
    "| Case | From |",
    "| --- | --- |",
    ...programRows,
    "",
  ].join("\n"));
  files.set("streaming/README.md", [
    "# streaming",
    "",
    "The programs of `program/`, streamed: the result after the last chunk and the end of the stream must equal the program's,",
    "and so must a batch parse of the joined chunks (language.md, section 4). Generated by `npm run openui:fixtures`; do not edit.",
    "",
    "| Case | Stream |",
    "| --- | --- |",
    ...streamRows,
    "",
  ].join("\n"));
  return files;
}

/** Every file under a folder, by path under it. */
function readTree(root: string, dir = root, out = new Map<string, string>()): Map<string, string> {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) readTree(root, path, out);
    else out.set(relative(root, path), readFileSync(path, "utf8"));
  }
  return out;
}

/** The paths where openui/fixtures differs from what generation writes: changed, missing or extra. */
export function staleFixtures(): string[] {
  const want = buildFixtures();
  let have = new Map<string, string>();
  try {
    have = readTree(FIXTURES_DIR);
  } catch {
    // No folder: every file is missing.
  }
  return [...new Set([...want.keys(), ...have.keys()])].filter((p) => want.get(p) !== have.get(p)).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    const stale = staleFixtures();
    if (stale.length) {
      console.error(`✗ ${FIXTURES_DIR} is stale (${stale.length} files, e.g. ${stale.slice(0, 3).join(", ")}): run npm run openui:fixtures`);
      process.exit(1);
    }
    console.log(`✓ ${FIXTURES_DIR} matches the A2UI fixtures and openui/library.json`);
  } else {
    const files = buildFixtures();
    rmSync(FIXTURES_DIR, { recursive: true, force: true });
    for (const [path, content] of files) {
      mkdirSync(dirname(join(FIXTURES_DIR, path)), { recursive: true });
      writeFileSync(join(FIXTURES_DIR, path), content);
    }
    console.log(`${FIXTURES_DIR}: ${files.size} files`);
  }
}
