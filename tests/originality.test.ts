import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["src", "playground/src", "site/src", ".design-sync"].filter(existsSync);
const FILES = ["README.md", "site/index.html", "site/kitchensink/index.html", "site/docs/index.html", "site/docs/frame.html"].filter(existsSync);
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    if (f === "node_modules" || f === ".cache") return [];
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|md|css|json|html)$/.test(f) ? [p] : [];
  });

const BANNED = [/intellij/i, /darcula/i, /\bexpui\b/i, /beautiful\s*ui/i, /beautifului/i, /\bclaude\b/i, /\bkeymap\b/i, /appearance & behavior|code style/i,
  /\b(opus|sonnet|haiku)[ -]?\d/i, /\bgpt-?\d/i, /\bgemini\b/i,
  /gradle|unresolved reference|collapse all|tests?: ?\d+ passed|\bkdoc\b/i,
  /temurin|corretto|graalvm|kotlin\/native|with coverage|ktlint|run inspections|indexing paused|copy reference|extract method|⇧F6|inline variable|extract function/i];
const JETBRAINS_OK = /JetBrains Mono/; // the font's proper name is allowed
const SYNC_TOOL_NAME = /Claude Design/g; // a sync tool's product name; stripped before the `claude` check
/* The site's install guides name the native build file and Gradle on purpose; demo content still may not. */
const INSTALL_OK = /build\.gradle\.kts|Gradle picks the variant/g;
/* Agent-facing pages name the coding agents and models people use with HorizonUI (Claude Code, Codex, Cursor, model ids):
 * the For agents page, the A2UI agent side page, install.md, the benchmark and the README's "For agents" section. Components and demo content
 * still may not. */
const AGENT_PAGES = /^site\/src\/(agents\/|agent-side\/|bench\/|shared\/agent-install\.ts$|a2ui\/Bench\.tsx$)/;
const AGENT_NAMES = /\bclaude\b(?: code| desktop| (?:mcp|plugin)\b)?|\bgpt-?[\w.-]*|\bgemini\b[\w.-]*|\b(?:opus|sonnet|haiku)[ -]?[\d.]+/gi;
const README_AGENTS = /\n## For agents\n[\s\S]*?(?=\n## |$)/;
const agentOk = (f: string, text: string) =>
  AGENT_PAGES.test(f) ? text.replace(AGENT_NAMES, "") : f === "README.md" ? text.replace(README_AGENTS, (s) => s.replace(AGENT_NAMES, "")) : text;

test("no references to other design systems, vendors or their names", () => {
  const offenders: string[] = [];
  for (const f of [...ROOTS.flatMap(walk), ...FILES]) {
    if (f.endsWith("fonts.css")) continue;
    const text = agentOk(f, readFileSync(f, "utf8").replace(SYNC_TOOL_NAME, "").replace(INSTALL_OK, ""));
    for (const rx of BANNED) if (rx.test(text)) offenders.push(`${f}: ${rx}`);
    for (const line of text.split("\n")) if (/jetbrains/i.test(line) && !JETBRAINS_OK.test(line)) offenders.push(`${f}: ${line.trim().slice(0, 80)}`);
  }
  expect(offenders).toEqual([]);
});

/* Sketches and design docs talk about IDE features on purpose, so only the reference systems' names and machine paths are checked there. */
const DOC_ROOTS = ["sketch", "docs"].filter(existsSync);
const DOC_BANNED = [/intellij/i, /darcula/i, /\bexpui\b/i, /beautiful[\s-]*ui/i, /\bIUI\b/, /\bBUI\b/, /\(IJ[),]/, /\/Users\/|\/home\/|~\/Developer/];

test("sketches and design docs do not name the reference systems or machine paths", () => {
  const docs = (d: string): string[] =>
    readdirSync(d).flatMap((f) => {
      const p = join(d, f);
      return statSync(p).isDirectory() ? docs(p) : /\.(md|html|css|py|cjs|js)$/.test(f) ? [p] : [];
    });
  const offenders: string[] = [];
  for (const f of DOC_ROOTS.flatMap(docs)) {
    const text = readFileSync(f, "utf8");
    for (const rx of DOC_BANNED) if (rx.test(text)) offenders.push(`${f}: ${rx}`);
    for (const line of text.split("\n")) if (/jetbrains/i.test(line.replace(/github\.com\/JetBrains\/JetBrainsMono|jetbrains[\s+_-]?mono/gi, ""))) offenders.push(`${f}: ${line.trim().slice(0, 80)}`);
  }
  expect(offenders).toEqual([]);
});

test("licence files exist and credit HorizonLoop SRL", () => {
  expect(readFileSync("LICENSE", "utf8")).toContain("Apache License\n                           Version 2.0, January 2004");
  expect(readFileSync("NOTICE", "utf8")).toContain("Copyright 2026 HorizonLoop SRL");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(pkg.license).toBe("Apache-2.0");
  expect(pkg.files).toEqual(expect.arrayContaining(["NOTICE", "THIRD_PARTY_NOTICES.md", "licenses"]));
  const notices = readFileSync("THIRD_PARTY_NOTICES.md", "utf8");
  for (const dep of ["Radix", "Lucide", "Inter", "JetBrains Mono", "tailwind-merge", "clsx", "React"]) expect(notices).toContain(dep);
});
