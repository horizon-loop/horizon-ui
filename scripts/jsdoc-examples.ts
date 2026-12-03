/* Writes an @example into every catalog component's JSDoc, taken from its stories (.design-sync/previews/<Name>.tsx, read
 * through buildDocsData), so an editor hover or an agent reading src/ sees real usage next to the API.
 *
 * A story is reduced to its JSX: the import lines, the layout wrapper (`<div style={pad}>`, a HorizonProvider that only
 * pins the preview) and the `export const X = () => (…)` shell go; a local demo component without props is inlined. The
 * helpers the JSX uses come along, and the whole must fit in MAX_LINES; a JSX tree that does not fit loses its multi-line
 * props and trailing children, behind a NOTE line.
 *
 * An agent copies the example, so it must stand alone: each one is compiled with only its story's HorizonUI and React
 * imports (compileErrors), and a name it does not define fails. The first story that gives a whole example passing that
 * check wins, then the first cut-down one; a component with none needs an entry in OVERRIDES. The block ends with an @see
 * link to the component's agent page, which also marks it as generated so a rerun replaces it.
 *
 *   npx tsx scripts/jsdoc-examples.ts          rewrite the examples
 *   npx tsx scripts/jsdoc-examples.ts --check  list components whose example is missing, stale or not self-contained; exit 1 if any
 *
 * tests/site/jsdoc-examples.test.ts runs the check. */
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocsData } from "./docs-data";
import type { ComponentDoc, StoryDoc } from "./docs-data";
import { componentUrl } from "./agent-docs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE_URL = "https://horizonui.dev/";
const MAX_LINES = 25;
const NOTE = "// see the docs page for the full example";
/* The generated tail of a JSDoc: blank line, @example fence, @see link to the agent page, close. */
const GENERATED = /\n[ \t]*\*\n[ \t]*\* @example\n[\s\S]*?\n[ \t]*\* @see \{@link https:\/\/horizonui\.dev\/docs\/components\/[a-z0-9-]+\.md\}\n[ \t]*\*\/$/;

/* ------------------------------------------------------------------ story → example */

/** A replacement in the story's text; an empty `text` deletes. */
interface Edit { start: number; end: number; text: string }
type Jsx = ts.JsxElement | ts.JsxSelfClosingElement | ts.JsxFragment;

/** What the example shows: a span of the story's text with edits, and the JSX element that trimming cuts down. */
interface Pick { start: number; end: number; edits: Edit[]; jsx: Jsx | undefined; fragmentOf?: ts.JsxElement }

const isJsx = (n: ts.Node): n is Jsx => ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n);
const meaningful = (kids: ts.NodeArray<ts.JsxChild>) => kids.filter((k) => !(ts.isJsxText(k) && k.containsOnlyTriviaWhiteSpaces));
const lineCount = (s: string) => s.split("\n").length;

function skipParens(e: ts.Expression): ts.Expression {
  while (ts.isParenthesizedExpression(e)) e = e.expression;
  return e;
}

/** The function a `const X = () => …` or `function X() {}` declares, if any. */
function functionOf(st: ts.Statement): ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration | undefined {
  if (ts.isFunctionDeclaration(st)) return st;
  if (!ts.isVariableStatement(st)) return undefined;
  const init = st.declarationList.declarations[0]?.initializer;
  return init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) ? init : undefined;
}

/** The JSX a block body returns first. */
function returnedJsx(body: ts.Block): Jsx | undefined {
  let found: Jsx | undefined;
  const visit = (n: ts.Node): void => {
    if (found || ts.isFunctionLike(n)) return;
    if (ts.isReturnStatement(n) && n.expression) {
      const e = skipParens(n.expression);
      if (isJsx(e)) found = e;
      return;
    }
    ts.forEachChild(n, visit);
  };
  body.statements.forEach(visit);
  return found;
}

function identifiersIn(node: ts.Node, out = new Set<string>()): Set<string> {
  if (ts.isIdentifier(node)) out.add(node.text);
  ts.forEachChild(node, (c) => { identifiersIn(c, out); });
  return out;
}

class Story {
  readonly sf: ts.SourceFile;
  /** Top-level non-exported declarations by name, in file order. */
  readonly helpers = new Map<string, ts.Statement>();
  readonly root: ts.Statement;

  constructor(readonly component: string, id: string, code: string) {
    this.sf = ts.createSourceFile(`${component}.tsx`, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let root: ts.Statement | undefined;
    for (const st of this.sf.statements) {
      if (ts.isVariableStatement(st)) {
        const exported = st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
        for (const d of st.declarationList.declarations) {
          if (!ts.isIdentifier(d.name)) continue;
          if (exported && d.name.text === id) root = st;
          else if (!exported) this.helpers.set(d.name.text, st);
        }
      } else if ((ts.isFunctionDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st)) && st.name) {
        this.helpers.set(st.name.text, st);
      }
    }
    if (!root) throw new Error(`jsdoc-examples: story ${component}.${id} not found in its code`);
    this.root = root;
  }

  /** A `<div style={pad}>`: its only attribute is a style naming a file-level object constant. */
  private isPadDiv(e: ts.JsxElement): boolean {
    const props = e.openingElement.attributes.properties;
    if (e.openingElement.tagName.getText() !== "div" || props.length !== 1) return false;
    const p = props[0];
    if (!ts.isJsxAttribute(p) || p.name.getText() !== "style" || !p.initializer || !ts.isJsxExpression(p.initializer)) return false;
    const ref = p.initializer.expression;
    const st = ref && ts.isIdentifier(ref) ? this.helpers.get(ref.text) : undefined;
    const init = st && ts.isVariableStatement(st) ? st.declarationList.declarations[0]?.initializer : undefined;
    const value = init && ts.isAsExpression(init) ? init.expression : init;
    return !!value && ts.isObjectLiteralExpression(value);
  }

  /** A wrapper around the story: a div with nothing but layout attributes (and a ref the preview drives), a provider that
   * only pins the preview, or a local component that renders such wrappers around its children. */
  private isWrapper(e: ts.JsxElement): boolean {
    const tag = e.openingElement.tagName.getText();
    if (tag === "HorizonProvider") return this.component !== "HorizonProvider";
    if (tag === "div") return e.openingElement.attributes.properties.every((p) => ts.isJsxAttribute(p) && ["style", "className", "ref"].includes(p.name.getText()));
    const st = this.helpers.get(tag);
    const fn = st && functionOf(st);
    return !!fn?.body && !ts.isBlock(fn.body) && this.passesChildren(skipParens(fn.body));
  }

  /** `{children}`, alone or inside wrappers. */
  private passesChildren(n: ts.Node): boolean {
    if (ts.isJsxExpression(n)) return !!n.expression && ts.isIdentifier(n.expression) && n.expression.text === "children";
    if (!ts.isJsxElement(n) || !this.isWrapper(n)) return false;
    const kids = meaningful(n.children);
    return kids.length === 1 && this.passesChildren(kids[0]);
  }

  /** A local demo component used without props (`<PortalDemo />`). */
  private localDemo(e: Jsx): ts.Statement | undefined {
    if (ts.isJsxFragment(e)) return undefined;
    const opening = ts.isJsxElement(e) ? e.openingElement : e;
    if (opening.attributes.properties.length || (ts.isJsxElement(e) && meaningful(e.children).length)) return undefined;
    const st = this.helpers.get(opening.tagName.getText());
    return st && functionOf(st) ? st : undefined;
  }

  /** Peels wrappers and prop-less demo components off the story's JSX. */
  pick(): Pick {
    const fn = functionOf(this.root);
    if (!fn?.body) throw new Error(`jsdoc-examples: ${this.component}: the first story is not a function`);
    // A story with hooks keeps its shell, minus `export`.
    if (ts.isBlock(fn.body)) return this.tidy({ start: this.declarationStart(this.root), end: this.root.end, edits: [], jsx: returnedJsx(fn.body) });
    let e = skipParens(fn.body);
    for (;;) {
      if (ts.isJsxElement(e) && this.isWrapper(e)) {
        const kids = meaningful(e.children);
        if (kids.length === 1 && isJsx(kids[0])) { e = kids[0]; continue; }
        if (kids.length && e.openingElement.tagName.getText() === "div") {
          // Several children side by side: keep them in a fragment.
          const edits = [{ start: e.openingElement.getStart(), end: e.openingElement.end, text: "<>" }, { start: e.closingElement.getStart(), end: e.closingElement.end, text: "</>" }];
          return this.tidy({ start: e.getStart(), end: e.end, edits, jsx: undefined, fragmentOf: e });
        }
      }
      const demo = isJsx(e) ? this.localDemo(e) : undefined;
      const demoFn = demo && functionOf(demo);
      if (demo && demoFn?.body) {
        if (!ts.isBlock(demoFn.body)) { e = skipParens(demoFn.body); continue; }
        return this.tidy({ start: this.declarationStart(demo), end: demo.end, edits: [], jsx: returnedJsx(demoFn.body) });
      }
      break;
    }
    if (!isJsx(e)) throw new Error(`jsdoc-examples: ${this.component}: the first story does not render JSX`);
    return this.tidy({ start: e.getStart(), end: e.end, edits: [], jsx: e });
  }

  /** Where a declaration starts once `export` is dropped. */
  private declarationStart(st: ts.Statement): number {
    return ts.isVariableStatement(st) ? st.declarationList.getStart() : st.getStart();
  }

  /** Inside the kept JSX, `<div style={pad}>` wrappers go too (their child moved out one level), and a prop-less local demo
   * component (`<Panels />`) is replaced by what it renders, so the example shows the component in use. */
  private tidy(p: Pick): Pick {
    const text = this.sf.text;
    const visit = (n: ts.Node): void => {
      if (n.getStart() >= p.end || n.end <= p.start) return;
      const inside = n.getStart() >= p.start && n.end <= p.end && n.end - n.getStart() < p.end - p.start;
      if (inside && ts.isJsxElement(n) && this.isPadDiv(n)) {
        const kids = meaningful(n.children);
        if (kids.length === 1 && isJsx(kids[0])) {
          const shift = this.column(kids[0].getStart()) - this.column(n.getStart());
          p.edits.push({ start: n.getStart(), end: n.end, text: this.dedent(kids[0].getStart(), kids[0].end, shift) });
          return;
        }
      }
      const demo = inside && ts.isJsxSelfClosingElement(n) && (ts.isJsxElement(n.parent) || ts.isJsxFragment(n.parent)) ? this.localDemo(n) : undefined;
      const body = demo && functionOf(demo)?.body;
      if (body && !ts.isBlock(body) && isJsx(skipParens(body))) {
        const jsx = skipParens(body);
        const kids = ts.isJsxFragment(jsx) ? meaningful(jsx.children) : [jsx];
        const first = kids[0].getStart();
        const rendered = this.dedent(first, kids[kids.length - 1].end, this.column(first)).split("\n");
        const lineStart = text.lastIndexOf("\n", n.getStart() - 1) + 1;
        const lineIndent = /^ */.exec(text.slice(lineStart))?.[0] ?? "";
        // `<Tabs …><Panels /></Tabs>` on one line: the inlined children get lines of their own.
        const sameLine = text.slice(lineStart, n.getStart()).trim() !== "";
        const indent = sameLine ? `${lineIndent}  ` : " ".repeat(this.column(n.getStart()));
        const block = rendered.map((l, i) => (i && l ? indent + l : l)).join("\n");
        p.edits.push({ start: n.getStart(), end: n.end, text: sameLine ? `\n${indent}${block}\n${lineIndent}` : block });
        return;
      }
      ts.forEachChild(n, visit);
    };
    visit(this.sf);
    return p;
  }

  private column(pos: number): number {
    return this.sf.getLineAndCharacterOfPosition(pos).character;
  }

  /** Source text with every line after the first moved left by `by` columns. */
  private dedent(start: number, end: number, by: number, text = this.sf.text.slice(start, end)): string {
    const strip = new RegExp(`^ {0,${by}}`);
    return text.split("\n").map((l, i) => (i ? l.replace(strip, "") : l)).join("\n");
  }

  /** The text of a pick with its edits applied; later edits win over the earlier ones they contain. */
  render(p: Pick): string {
    const kept: Edit[] = [];
    for (const e of p.edits) {
      for (let i = kept.length - 1; i >= 0; i--) if (kept[i].start >= e.start && kept[i].end <= e.end) kept.splice(i, 1);
      kept.push(e);
    }
    let text = this.sf.text.slice(p.start, p.end);
    for (const e of kept.sort((a, b) => b.start - a.start)) text = text.slice(0, e.start - p.start) + e.text + text.slice(e.end - p.start);
    return this.dedent(p.start, p.end, this.column(p.start), text).split("\n").map((l) => l.trimEnd()).join("\n");
  }

  /** File-level helpers the rendered text uses, followed transitively, in file order. */
  helpersFor(text: string, self: ts.Statement | undefined): string[] {
    const need = identifiersIn(ts.createSourceFile("x.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
    const picked = new Set<ts.Statement>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const [name, st] of this.helpers) {
        if (st === self || picked.has(st) || !need.has(name)) continue;
        picked.add(st);
        identifiersIn(st, need);
        grew = true;
      }
    }
    return this.sf.statements.filter((st) => picked.has(st)).map((st) => this.render({ start: this.declarationStart(st), end: st.end, edits: [], jsx: undefined }));
  }

  /** Cuts the pick's JSX down until `fits`: multi-line props first (longest first), then children from the end. */
  trim(p: Pick, fits: (text: string) => boolean): string | undefined {
    const host = p.fragmentOf ?? p.jsx;
    if (!host) return undefined;
    const props = ts.isJsxFragment(host) ? [] : [...(ts.isJsxElement(host) ? host.openingElement : host).attributes.properties];
    const cuts: Edit[] = props
      .filter((a) => a.getText().includes("\n"))
      .sort((a, b) => lineCount(b.getText()) - lineCount(a.getText()))
      .map((a) => ({ start: a.pos, end: a.end, text: "" }));
    if (!ts.isJsxSelfClosingElement(host)) {
      const kids = meaningful(host.children);
      for (let i = kids.length - 1; i >= 1; i--) {
        const k = kids[i];
        const before = host.children[host.children.indexOf(k) - 1];
        const start = before && ts.isJsxText(before) && before.containsOnlyTriviaWhiteSpaces ? before.pos : k.pos;
        cuts.push({ start, end: k.end, text: "" });
      }
    }
    const edits = [...p.edits];
    for (const cut of cuts) {
      edits.push(cut);
      const text = this.render({ ...p, edits });
      if (fits(text)) return text;
    }
    return undefined;
  }

  /** The story's imports an example may lean on without defining them: HorizonUI's and React's. */
  imports(): string {
    return this.sf.statements
      .filter((st) => ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && ["@horizonloop/ui", "react"].includes(st.moduleSpecifier.text))
      .map((st) => st.getText())
      .join("\n");
  }
}

/** An example and the imports it compiles with (left out of the JSDoc: they are the package's own names). */
export interface Example { code: string; imports: string; from: string }

/** One story as an example: its JSX with the helpers it uses (`full`), or, when that passes MAX_LINES, the JSX cut down
 * behind the NOTE line (`trimmed`). Neither is kept if it cannot fit. */
export function storyExamples(component: string, s: StoryDoc): { full?: Example; trimmed?: Example } {
  const story = new Story(component, s.id, s.code);
  const p = story.pick();
  const self = story.sf.statements.find((st) => st.getStart() <= p.start && st.end >= p.end && story.helpers.has(nameOf(st)));
  const withHelpers = (main: string) => [...story.helpersFor(main, self), main].join("\n\n");
  const example = (code: string): Example => ({ code, imports: story.imports(), from: `story ${s.id}` });
  const full = withHelpers(story.render(p));
  if (lineCount(full) <= MAX_LINES) return { full: example(full) };
  const trimmed = story.trim(p, (t) => lineCount(withHelpers(t)) < MAX_LINES);
  return trimmed === undefined ? {} : { trimmed: example(`${NOTE}\n${withHelpers(trimmed)}`) };
}

function nameOf(st: ts.Statement): string {
  if (ts.isVariableStatement(st)) return st.declarationList.declarations[0]?.name.getText() ?? "";
  return (ts.isFunctionDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st)) && st.name ? st.name.text : "";
}

/* ------------------------------------------------------------------ typecheck */

/** Compiles each example as a module holding only its imports and its code, against src/ through the tsconfig paths.
 * A name the example uses without defining it (nor importing it from HorizonUI or React, nor a JS global) fails as
 * "Cannot find name"; a wrong prop fails too. Returns each example's errors, in order. */
export function compileErrors(examples: Example[]): string[][] {
  const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(join(ROOT, "tsconfig.json"), ts.sys.readFile).config, ts.sys, ROOT);
  const options: ts.CompilerOptions = { ...cfg.options, types: [], noEmit: true };
  const files = examples.map((_, i) => join(ROOT, "scripts", `.jsdoc-example-${i}.tsx`));
  const virtual = new Map(files.map((f, i) => [f, `${examples[i].imports}\n\n${examples[i].code}\n`]));
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile;
  host.getSourceFile = (file, lang, ...rest) => {
    const text = virtual.get(file);
    return text === undefined ? getSourceFile(file, lang, ...rest) : ts.createSourceFile(file, text, lang, true, ts.ScriptKind.TSX);
  };
  host.fileExists = (file) => virtual.has(file) || ts.sys.fileExists(file);
  host.readFile = (file) => virtual.get(file) ?? ts.sys.readFile(file);
  const program = ts.createProgram(files, options, host);
  return files.map((f, i) => {
    const sf = program.getSourceFile(f);
    if (!sf) return [`${f} was not compiled`];
    const offset = lineCount(examples[i].imports) + 1;
    return [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)].map((d) => {
      const line = d.start === undefined ? 0 : sf.getLineAndCharacterOfPosition(d.start).line + 1 - offset;
      return `line ${line}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;
    });
  });
}

/* ------------------------------------------------------------------ JSDoc */

/** The JSDoc block above a component's declaration in its source file. */
function docRange(sf: ts.SourceFile, name: string): { start: number; end: number } {
  for (const st of sf.statements) {
    const decl = ts.isFunctionDeclaration(st) && st.name?.text === name
      ? st
      : ts.isVariableStatement(st) ? st.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name) : undefined;
    if (!decl) continue;
    const doc = ts.getJSDocCommentsAndTags(decl).filter(ts.isJSDoc).at(-1);
    if (!doc) throw new Error(`jsdoc-examples: ${name} in ${sf.fileName} has no JSDoc`);
    return { start: doc.pos, end: doc.end };
  }
  throw new Error(`jsdoc-examples: ${name} is not declared at the top level of ${sf.fileName}`);
}

/** A JSDoc block with the generated example as its tail (replacing any earlier one). */
export function withExample(comment: string, indent: string, code: string, url: string): string {
  if (code.includes("*/")) throw new Error(`jsdoc-examples: an example for ${url} contains "*/"`);
  const head = comment.replace(GENERATED, " */").replace(/\s*\*\/$/, "").replace(/(\n[ \t]*\*[ \t]*)+$/, "").trimEnd();
  const line = (s: string) => (s ? `${indent} * ${s}` : `${indent} *`);
  return [head, line(""), line("@example"), line("```tsx"), ...code.split("\n").map(line), line("```"), line(`@see {@link ${url}}`), `${indent} */`].join("\n");
}

/* ------------------------------------------------------------------ choice */

/** Hand-written examples for components none of whose stories reduces to a self-contained one within MAX_LINES. Each is a
 * mini story: its import lines (left out of the JSDoc), then the code. They compile with the others. */
const OVERRIDES: Record<string, string> = {
  // Its stories share a 25-line demo card.
  HorizonProvider: `import { Button, Card, HorizonProvider } from "@horizonloop/ui";

<HorizonProvider theme="light" density="comfortable">
  <Card title="Build #1284" description="main · 2m 14s">
    <Button variant="primary">Deploy</Button>
  </Card>
</HorizonProvider>`,
  // Its story renders a slot and fills it from a sibling; cut down, the slot never mounts.
  Portal: `import { Badge, HorizonProvider, Portal } from "@horizonloop/ui";

// Renders into document.body (or \`container\`), still in the dark theme.
<HorizonProvider theme="dark">
  <Portal>
    <Badge tone="success" variant="soft">42 tests passed</Badge>
  </Portal>
</HorizonProvider>`,
  // Its stories share eight runs and five columns.
  FilteredTable: `import { Badge, FilteredTable } from "@horizonloop/ui";

type Run = { id: string; name: string; status: "passing" | "failing"; owner: string };

const RUNS: Run[] = [
  { id: "r1", name: "InvoiceServiceTest", status: "passing", owner: "Ada Lovelace" },
  { id: "r2", name: "PaymentGatewayTest", status: "failing", owner: "Grace Hopper" },
  { id: "r3", name: "RateTableTest", status: "failing", owner: "Alan Turing" },
];

const COLUMNS = [
  { key: "name", header: "Test", sortable: true, mono: true, accessor: (r: Run) => r.name },
  { key: "status", header: "Status", accessor: (r: Run) => r.status, render: (r: Run) => <Badge tone={r.status === "passing" ? "success" : "danger"}>{r.status}</Badge> },
  { key: "owner", header: "Owner", accessor: (r: Run) => r.owner },
];

<FilteredTable columns={COLUMNS} rows={RUNS} defaultFilters={[{ id: "f1", field: "status", op: "is", value: "failing" }]} />`,
  // Its stories share two files of hunks, 35 lines.
  DiffReview: `import { DiffReview, highlight } from "@horizonloop/ui";
import type { CodeLine, DiffFile } from "@horizonloop/ui";

const line = (text: string, diff?: "add" | "remove"): CodeLine => ({ ...highlight(text, "kotlin")[0], diff });

const FILES: DiffFile[] = [
  { path: "billing/RateTable.kt", kind: "kotlin", added: 1, removed: 1, hunks: [
    { id: "h1", header: "@@ -6,3 +6,3 @@ fun lookup", lines: [
      line("    fun lookup(currency: Currency): Rate? {"),
      line("        return cache[currency]", "remove"),
      line("        return cache[currency] ?: source.fetch(currency)", "add"),
      line("    }"),
    ] },
  ] },
];

<DiffReview files={FILES} />`,
};

function overrideExample(name: string, text: string): Example {
  const imports = text.match(/^import .*;$/gm) ?? [];
  const code = text.replace(/^import .*;$/gm, "").trim();
  if (lineCount(code) > MAX_LINES) throw new Error(`jsdoc-examples: the ${name} override is longer than ${MAX_LINES} lines`);
  return { imports: imports.join("\n"), code, from: "override" };
}

/** A component's examples, best first: its override alone if it has one, else every story whole, then every story cut down. */
function candidates(c: ComponentDoc): Example[] {
  const override = OVERRIDES[c.name];
  if (override !== undefined) return [overrideExample(c.name, override)];
  const fromStories = c.stories.map((s) => storyExamples(c.name, s));
  return [...fromStories.flatMap((e) => (e.full ? [e.full] : [])), ...fromStories.flatMap((e) => (e.trimmed ? [e.trimmed] : []))];
}

/** Each component's first candidate that compiles on its own, else the reason none does. The first candidates are
 * compiled together, then every other candidate of the components still open: two programs instead of one per story. */
function chooseExamples(components: ComponentDoc[]): Map<string, Example | string> {
  const all = new Map(components.map((c) => [c.name, candidates(c)]));
  const chosen = new Map<string, Example | string>();
  const firsts = components.flatMap((c) => all.get(c.name)!.slice(0, 1).map((e) => ({ name: c.name, e })));
  const firstErrors = compileErrors(firsts.map((f) => f.e));
  firsts.forEach((f, i) => { if (!firstErrors[i].length) chosen.set(f.name, f.e); });
  const rest = components.filter((c) => !chosen.has(c.name)).flatMap((c) => all.get(c.name)!.slice(1).map((e) => ({ name: c.name, e })));
  const restErrors = compileErrors(rest.map((r) => r.e));
  rest.forEach((r, i) => { if (!restErrors[i].length && !chosen.has(r.name)) chosen.set(r.name, r.e); });
  for (const c of components) {
    if (chosen.has(c.name)) continue;
    const tried = all.get(c.name)!;
    const first = firsts.findIndex((f) => f.name === c.name);
    const why = first < 0 ? "no story fits in 25 lines" : `${tried[0].from}: ${firstErrors[first].join("; ")}`;
    chosen.set(c.name, `${c.name}: none of ${tried.length} example(s) is self-contained and compiles (${why}); add it to OVERRIDES`);
  }
  return chosen;
}

/* ------------------------------------------------------------------ files */

interface FilePlan { file: string; before: string; after: string; changed: string[] }
interface Plan { files: FilePlan[]; problems: string[] }

function plan(): Plan {
  const components = buildDocsData().components;
  const chosen = chooseExamples(components);
  const problems = [...chosen.values()].filter((v) => typeof v === "string");
  const byFile = new Map<string, ComponentDoc[]>();
  for (const c of components) byFile.set(c.source, [...(byFile.get(c.source) ?? []), c]);
  const files = [...byFile].map(([source, comps]) => {
    const file = join(ROOT, source);
    const before = readFileSync(file, "utf8");
    const sf = ts.createSourceFile(file, before, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const edits = comps.flatMap((c) => {
      const example = chosen.get(c.name);
      if (typeof example !== "object") return [];
      const { start, end } = docRange(sf, c.name);
      const indent = before.slice(before.lastIndexOf("\n", start - 1) + 1, start);
      if (indent.trim()) throw new Error(`jsdoc-examples: ${c.name}'s JSDoc does not start its line`);
      const comment = before.slice(start, end);
      const next = withExample(comment, indent, example.code, componentUrl(SITE_URL, c.slug));
      return [{ name: c.name, start, end, text: next, changed: next !== comment }];
    });
    let after = before;
    for (const e of [...edits].sort((a, b) => b.start - a.start)) after = after.slice(0, e.start) + e.text + after.slice(e.end);
    return { file, before, after, changed: edits.filter((e) => e.changed).map((e) => e.name) };
  });
  return { files, problems };
}

/** `stale`: components whose JSDoc @example is missing or differs from the generated one. `problems`: components with no
 * self-contained example that compiles. */
export function checkJsdocExamples(): { stale: string[]; problems: string[] } {
  const { files, problems } = plan();
  return { stale: files.flatMap((p) => p.changed), problems };
}

/** Rewrites the stale examples; returns the components updated and the problems left. */
export function writeJsdocExamples(): { updated: string[]; problems: string[] } {
  const { files, problems } = plan();
  for (const p of files) if (p.after !== p.before) writeFileSync(p.file, p.after);
  return { updated: files.flatMap((p) => p.changed), problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (process.argv.includes("--check")) {
    const { stale, problems } = checkJsdocExamples();
    if (stale.length) console.error(`JSDoc @example missing or stale for ${stale.length} component(s): ${stale.join(", ")}\nRun: npx tsx scripts/jsdoc-examples.ts`);
    for (const p of problems) console.error(p);
    if (stale.length || problems.length) process.exit(1);
    console.log("JSDoc examples are up to date.");
  } else {
    const { updated, problems } = writeJsdocExamples();
    console.log(`Updated ${updated.length} JSDoc example(s)${updated.length ? `: ${updated.join(", ")}` : "."}`);
    for (const p of problems) console.error(p);
    if (problems.length) process.exit(1);
  }
}
