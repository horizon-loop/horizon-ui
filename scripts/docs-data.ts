/* Data behind the docs app (site/docs): one record per exported component, read from the code so it never drifts.
 *
 *   description, props, keyboard  the TypeScript source in src/ (compiler API): the component's JSDoc, its props type with
 *                                 each prop's type text, optionality, JSDoc and default (a destructuring default in the
 *                                 component, else a "Default x." line or @default tag in the prop's JSDoc). Keyboard rows
 *                                 are the JSDoc sentences that name keys; a component whose docs name none gets none.
 *   examples                      .design-sync/previews/<Name>.tsx, the stories: each exported story with a self-contained
 *                                 copy of its code (the imports and file-level helpers it uses). The site renders them live.
 *   related, radix                what the component's own code and its stories use.
 *
 * The site's Vite plugin (site/vite.config.ts) calls buildDocsData() on every dev start and build, and serves the result as
 * `virtual:hz-docs`; tests/site/docs-data.test.ts checks it covers the catalog. Runtime availability is not here: it comes
 * from site/src/docs/runtimes.json (scripts/scan-runtimes.ts). */
import ts from "typescript";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG } from "../site/src/shared/catalog";

export interface PropDoc {
  name: string;
  type: string;
  optional: boolean;
  /** The default as written in the code; with `demo`, the value once any data prop is passed. */
  default?: string;
  /** The default is the built-in demo (the demo rule). */
  demo?: true;
  /** The string literals the prop accepts, when its type is a union of them (also behind an alias such as ControlSize). */
  values?: string[];
  description: string;
}
export interface KeyRow {
  /** Each entry is one shortcut, as its keycaps: [["⌘", "Enter"], ["Escape"]]. */
  keys: string[][];
  action: string;
  /** The prop whose JSDoc documents the keys, if it is not the component's own JSDoc. */
  prop?: string;
}
export interface StoryDoc {
  /** Export name in the preview file. */
  id: string;
  title: string;
  code: string;
}
export interface ComponentDoc {
  name: string;
  slug: string;
  family: string;
  /** JSDoc paragraphs; the first is the lede. */
  description: string[];
  /** First sentence of the description, for indexes and llms.txt. */
  summary: string;
  /** Path under src/components (or src/), e.g. "actions/Toolbar.tsx". */
  source: string;
  radix: string[];
  props: PropDoc[];
  /** Heritage of the props type when some props come from React's DOM types (not listed one by one). */
  inherits: string[];
  /** Fixed preview size from .design-sync/config.json, for overlays and full screens (Dialog 900 × 600, AppFrame 1280 × 800). */
  viewport?: { width: number; height: number };
  keyboard: KeyRow[];
  stories: StoryDoc[];
  related: string[];
}
/** One export of @horizonloop/ui/behaviors (src/behaviors.ts), from its JSDoc: a page at docs/behaviors/<slug>.md. */
export interface BehaviorDoc {
  name: string;
  slug: string;
  kind: "hook" | "function" | "constant" | "type";
  description: string[];
  summary: string;
  /** The declaration as TypeScript prints it (a type's fields are in `fields`). */
  signature: string;
  source: string;
  fields?: { name: string; type: string; optional: boolean; doc: string }[];
}

export interface DocsData {
  components: ComponentDoc[];
  behaviors: BehaviorDoc[];
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PREVIEWS = join(ROOT, ".design-sync/previews");

export const slugOf = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").toLowerCase();

/** "CanvasTools" → "Canvas tools", "AIActions" → "AI actions". */
function storyTitle(id: string): string {
  const words = id.match(/[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+/g) ?? [id];
  return words.map((w, i) => (i === 0 || /^[A-Z0-9]+$/.test(w) ? w : w.toLowerCase())).join(" ");
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](?=\s+[A-Z`]|$)/);
  return (m ? m[0] : text).trim();
}

/* ------------------------------------------------------------------ keyboard */

const MOD: Record<string, string> = { Cmd: "⌘", "⌘": "⌘", Ctrl: "Ctrl", Shift: "Shift", Option: "⌥", Alt: "Alt" };
const ARROW: Record<string, string> = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Up: "↑", Down: "↓", Left: "←", Right: "→" };
const KEY_NAMES = "Enter|Escape|Esc|Tab|Space|Backspace|Delete|Home|End|PageUp|PageDown|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Up|Down|Left|Right|F\\d{1,2}";
/* A key named in prose: an optional chain of modifiers, then a named key (or a letter after a modifier), standing alone as a word.
 * "Tab" in "Tabs" or "TabPanel", "Right" in "Right-aligned" are not keys. Generic arrows ("arrow keys", "arrows") count too. */
const KEY_RE = new RegExp(
  `(?<![\\w-])(?:((?:(?:Cmd|Ctrl|Shift|Option|Alt)\\+|⌘)+)([A-Z](?![\\w-])|${KEY_NAMES})|(${KEY_NAMES}))(?![\\w-])|(?<![\\w-])([Aa]rrow keys|[Aa]rrow-key|[Aa]rrows)(?![\\w-])`,
  "g",
);
const BARE_DIRECTION = /^(Up|Down|Left|Right)$/;

function keysIn(clause: string): string[][] {
  const matches = [...clause.matchAll(KEY_RE)];
  // A bare direction word is a key only beside another one ("Up/Down", "Left and Right"); alone it is prose ("Left, right and bottom panels").
  const pairedDirections = matches.filter((m) => m[3] && BARE_DIRECTION.test(m[3])).length > 1;
  const out: string[][] = [];
  for (const m of matches) {
    let combo: string[];
    if (m[4]) combo = ["Arrow keys"];
    else {
      if (m[3] && BARE_DIRECTION.test(m[3]) && !pairedDirections) continue;
      const mods = m[1] ? m[1].split(/\+|(?<=⌘)/).filter(Boolean).map((k) => MOD[k] ?? k) : [];
      const key = m[2] ?? m[3];
      combo = [...mods, ARROW[key] ?? (key === "Esc" ? "Escape" : key)];
    }
    if (!out.some((c) => c.join("+") === combo.join("+"))) out.push(combo);
  }
  return out;
}

/** Clauses of a JSDoc text: sentences, then the parts of a sentence split at a semicolon or a colon. */
function clauses(text: string): string[] {
  return squash(text)
    .split(/(?<=[.!?])\s+(?=[A-Z`⌘])/)
    .flatMap((s) => s.split(/[;:]\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

const sentenceCase = (s: string) => {
  const t = s.charAt(0).toUpperCase() + s.slice(1);
  return /[.!?)]$/.test(t) ? t : `${t}.`;
};

function keyboardRows(description: string, props: PropDoc[]): KeyRow[] {
  const rows: KeyRow[] = [];
  const seen = new Set<string>();
  const add = (text: string, prop?: string) => {
    for (const c of clauses(text)) {
      const keys = keysIn(c);
      if (!keys.length) continue;
      // A clause that only repeats keys already covered (e.g. "the ⌘K keycap shows only then") adds no action.
      const fresh = keys.filter((k) => !seen.has(k.join("+")));
      if (!fresh.length) continue;
      keys.forEach((k) => seen.add(k.join("+")));
      rows.push({ keys, action: sentenceCase(c), ...(prop ? { prop } : {}) });
    }
  };
  add(description);
  for (const p of props) add(p.description, p.name);
  return rows;
}

/* ------------------------------------------------------------------ props */

interface Default { text?: string; demo: boolean }

/** Destructuring defaults in the component (`{ size = "md" }`, `const { … } = props`). `demo ? X : Y` is the demo rule: the
 * default is the built-in demo, falling back to Y once any data prop is passed. */
function bindingDefaults(fn: ts.Node, propsParam: string | undefined): Map<string, Default> {
  const out = new Map<string, Default>();
  const take = (pattern: ts.ObjectBindingPattern) => {
    for (const el of pattern.elements) {
      if (el.dotDotDotToken || !el.initializer) continue;
      const key = el.propertyName ? el.propertyName.getText().replace(/^["']|["']$/g, "") : el.name.getText();
      if (out.has(key)) continue;
      const init = el.initializer;
      if (ts.isConditionalExpression(init) && /^(demo|isDemo\(.*\))$/.test(init.condition.getText())) {
        const fallback = squash(init.whenFalse.getText());
        out.set(key, { text: fallback === "undefined" ? undefined : fallback, demo: true });
      } else out.set(key, { text: squash(init.getText()), demo: false });
    }
  };
  const visit = (n: ts.Node) => {
    if (ts.isParameter(n) && ts.isObjectBindingPattern(n.name)) take(n.name);
    // const { a = 1 } = props
    if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer && propsParam && ts.isIdentifier(n.initializer) && n.initializer.text === propsParam) take(n.name);
    // Nested components (render helpers) have their own props; stop at function boundaries below the component.
    if (n !== fn && (ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n)) && !ts.isParameter(n.parent)) return;
    ts.forEachChild(n, visit);
  };
  visit(fn);
  return out;
}

/** The string literals a prop accepts, when its type is nothing but string literals (behind any alias: ControlSize, keyof typeof SIZE). */
function literalValues(type: ts.Type): string[] | undefined {
  const parts = (type.isUnion() ? type.types : [type]).filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
  if (!parts.length || !parts.every((t) => t.isStringLiteral())) return undefined;
  return parts.map((t) => (t as ts.StringLiteralType).value);
}

function jsdocDefault(prop: ts.Symbol, checker: ts.TypeChecker, description: string): string | undefined {
  const tag = prop.getJsDocTags(checker).find((t) => t.name === "default" || t.name === "defaultValue");
  if (tag?.text) return squash(ts.displayPartsToString(tag.text));
  const m = description.match(/\bDefault(?:s to|:)?\s+(`[^`]+`|"[^"]+"|-?\d[\w.]*|true|false|null)(?=[.,;:)\s]|$)/);
  return m ? m[1].replace(/^`|`$/g, "") : undefined;
}

/** The function that implements a component export: a declaration, or an arrow/function initializer (unwrapping memo()). */
function implementation(decl: ts.Declaration): ts.SignatureDeclaration | undefined {
  if (ts.isFunctionDeclaration(decl)) return decl;
  if (ts.isVariableDeclaration(decl) && decl.initializer) {
    let init: ts.Expression = decl.initializer;
    while (ts.isCallExpression(init) && init.arguments.length) init = init.arguments[0];
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init;
  }
  return undefined;
}

function inNodeModules(d: ts.Declaration) {
  return d.getSourceFile().fileName.includes("/node_modules/");
}

function propsOf(sym: ts.Symbol, decl: ts.Declaration, checker: ts.TypeChecker): { props: PropDoc[]; inherits: string[] } {
  const type = checker.getTypeOfSymbolAtLocation(sym, decl);
  const sig = type.getCallSignatures()[0];
  const param = sig?.getParameters()[0];
  if (!sig || !param) return { props: [], inherits: [] };
  const paramDecl = param.valueDeclaration as ts.ParameterDeclaration | undefined;
  const propsType = checker.getTypeOfSymbol(param);
  const fn = implementation(decl);
  const defaults = fn ? bindingDefaults(fn, paramDecl && ts.isIdentifier(paramDecl.name) ? paramDecl.name.text : undefined) : new Map<string, Default>();

  const props: PropDoc[] = [];
  let skipped = 0;
  for (const p of checker.getPropertiesOfType(propsType)) {
    const decls = p.getDeclarations() ?? [];
    if (decls.length && decls.every(inNodeModules)) { skipped++; continue; }
    const d = decls.find((x) => !inNodeModules(x));
    const typeNode = d && (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) ? d.type : undefined;
    const propType = checker.getTypeOfSymbolAtLocation(p, d ?? decl);
    const typeText = typeNode ? squash(typeNode.getText()) : checker.typeToString(propType, undefined, ts.TypeFormatFlags.NoTruncation);
    const description = squash(ts.displayPartsToString(p.getDocumentationComment(checker)));
    const optional = (p.flags & ts.SymbolFlags.Optional) !== 0;
    const bound = defaults.get(p.name);
    const def = bound ? bound.text : jsdocDefault(p, checker, description);
    const values = literalValues(propType);
    props.push({
      name: p.name,
      type: typeText.replace(/\bReact\./g, ""),
      optional,
      ...(def !== undefined ? { default: def } : {}),
      ...(bound?.demo ? { demo: true } : {}),
      ...(values && values.length > 1 ? { values } : {}),
      description,
    });
  }

  const inherits: string[] = [];
  if (skipped) {
    const typeDecl = paramDecl?.type;
    const heritage = (node: ts.Node | undefined): void => {
      if (!node) return;
      if (ts.isTypeReferenceNode(node)) {
        const target = checker.getSymbolAtLocation(node.typeName);
        const resolved = target && target.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(target) : target;
        const td = resolved?.getDeclarations()?.[0];
        if (td && ts.isInterfaceDeclaration(td) && !inNodeModules(td)) {
          td.heritageClauses?.forEach((h) => h.types.forEach((t) => heritage(t)));
          return;
        }
        if (td && ts.isTypeAliasDeclaration(td) && !inNodeModules(td)) return heritage(td.type);
        inherits.push(squash(node.getText()));
      } else if (ts.isExpressionWithTypeArguments(node)) {
        const target = checker.getSymbolAtLocation(node.expression);
        const resolved = target && target.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(target) : target;
        const td = resolved?.getDeclarations()?.[0];
        if (td && ts.isInterfaceDeclaration(td) && !inNodeModules(td)) td.heritageClauses?.forEach((h) => h.types.forEach((t) => heritage(t)));
        else inherits.push(squash(node.getText()));
      } else if (ts.isIntersectionTypeNode(node)) node.types.forEach(heritage);
    };
    heritage(typeDecl);
  }
  return { props, inherits: [...new Set(inherits)].map((t) => t.replace(/React\./g, "")) };
}

/* ------------------------------------------------------------------ stories */

function identifiersIn(node: ts.Node, out = new Set<string>()): Set<string> {
  if (ts.isIdentifier(node)) out.add(node.text);
  ts.forEachChild(node, (c) => { identifiersIn(c, out); });
  return out;
}

interface PreviewFile { stories: StoryDoc[]; uses: string[] }

function readStories(name: string): PreviewFile {
  const file = join(PREVIEWS, `${name}.tsx`);
  if (!existsSync(file)) return { stories: [], uses: [] };
  const text = readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports: { from: string; names: string[]; typeOnly: boolean }[] = [];
  const helpers: { names: string[]; node: ts.Statement }[] = [];
  const stories: { id: string; node: ts.VariableStatement }[] = [];
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && st.importClause?.namedBindings && ts.isNamedImports(st.importClause.namedBindings)) {
      imports.push({ from: (st.moduleSpecifier as ts.StringLiteral).text, names: st.importClause.namedBindings.elements.map((e) => e.name.text), typeOnly: !!st.importClause.isTypeOnly });
    } else if (ts.isVariableStatement(st)) {
      const names = st.declarationList.declarations.map((d) => d.name.getText());
      const exported = st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (exported) for (const n of names) stories.push({ id: n, node: st });
      else helpers.push({ names, node: st });
    } else if (ts.isFunctionDeclaration(st) && st.name) {
      helpers.push({ names: [st.name.text], node: st });
    } else if (ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st)) {
      helpers.push({ names: [st.name.text], node: st });
    }
  }
  const uses = new Set<string>();
  const out = stories.map(({ id, node }) => {
    // The story plus every file-level helper it reaches, in file order.
    const need = identifiersIn(node);
    const picked = new Set<(typeof helpers)[number]>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const h of helpers) {
        if (picked.has(h) || !h.names.some((n) => need.has(n))) continue;
        picked.add(h);
        identifiersIn(h.node, need);
        grew = true;
      }
    }
    const lines: string[] = [];
    for (const imp of imports) {
      const used = imp.names.filter((n) => need.has(n));
      if (!used.length) continue;
      if (imp.from === "@horizonloop/ui") used.forEach((n) => uses.add(n));
      lines.push(`import ${imp.typeOnly ? "type " : ""}{ ${used.join(", ")} } from "${imp.from}";`);
    }
    const body = [...helpers.filter((h) => picked.has(h)).map((h) => h.node.getText()), node.getText()];
    return { id, title: storyTitle(id), code: `${lines.join("\n")}\n\n${body.join("\n\n")}\n` };
  });
  return { stories: out, uses: [...uses] };
}

/* ------------------------------------------------------------------ components */

function radixUsed(decl: ts.Declaration): string[] {
  const sf = decl.getSourceFile();
  const local = new Map<string, string>();
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && (st.moduleSpecifier as ts.StringLiteral).text === "radix-ui" && st.importClause?.namedBindings && ts.isNamedImports(st.importClause.namedBindings)) {
      for (const e of st.importClause.namedBindings.elements) local.set(e.name.text, (e.propertyName ?? e.name).text);
    }
  }
  const node = ts.isVariableDeclaration(decl) ? decl.parent.parent : decl;
  return [...new Set([...identifiersIn(node)].filter((n) => local.has(n)).map((n) => local.get(n)!))];
}

/** Catalog components the implementation itself renders, in order of first use. */
function rendersOf(decl: ts.Declaration, catalog: Set<string>, self: string): string[] {
  const out: string[] = [];
  const node = ts.isVariableDeclaration(decl) ? decl.parent.parent : decl;
  const visit = (n: ts.Node) => {
    if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && ts.isIdentifier(n.tagName)) {
      const t = n.tagName.text;
      if (t !== self && catalog.has(t) && !out.includes(t)) out.push(t);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return out;
}

export function buildDocsData(): DocsData {
  const configPath = join(ROOT, "tsconfig.json");
  const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, ROOT);
  const program = ts.createProgram([join(ROOT, "src/index.ts"), join(ROOT, "src/behaviors.ts")], { ...cfg.options, types: [], noEmit: true });
  const checker = program.getTypeChecker();
  const index = program.getSourceFile(join(ROOT, "src/index.ts"));
  if (!index) throw new Error("docs-data: src/index.ts not found");
  const moduleSym = checker.getSymbolAtLocation(index)!;
  const exports = new Map(checker.getExportsOfModule(moduleSym).map((s) => [s.name, s]));
  const catalog = new Set(CATALOG.flatMap((g) => g.components));
  const overrides: Record<string, { viewport?: string }> = JSON.parse(readFileSync(join(ROOT, ".design-sync/config.json"), "utf8")).overrides ?? {};

  const components: ComponentDoc[] = [];
  for (const group of CATALOG) {
    for (const name of group.components) {
      const alias = exports.get(name);
      if (!alias) throw new Error(`docs-data: ${name} is in the catalog but not exported from src/index.ts`);
      const sym = alias.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(alias) : alias;
      const decl = sym.valueDeclaration ?? sym.declarations?.[0];
      if (!decl) throw new Error(`docs-data: no declaration for ${name}`);
      const text = ts.displayPartsToString(sym.getDocumentationComment(checker));
      const description = text.split(/\n\s*\n/).map(squash).filter(Boolean);
      const { props, inherits } = propsOf(sym, decl, checker);
      const { stories, uses } = readStories(name);
      const related = [...rendersOf(decl, catalog, name), ...uses.filter((u) => u !== name && u !== "HorizonProvider" && catalog.has(u))];
      const [vw, vh] = (overrides[name]?.viewport ?? "").split("x").map(Number);
      components.push({
        name,
        slug: slugOf(name),
        family: group.group,
        description,
        summary: description.length ? firstSentence(description[0]) : "",
        source: relative(ROOT, decl.getSourceFile().fileName),
        radix: radixUsed(decl),
        props,
        inherits,
        keyboard: keyboardRows(text, props),
        stories,
        related: [...new Set(related)].slice(0, 6),
        ...(vw && vh ? { viewport: { width: vw, height: vh } } : {}),
      });
    }
  }
  return { components, behaviors: behaviorDocs(program, checker) };
}

/** The behaviors export, one doc per name, in src/behaviors.ts's order. Every export needs JSDoc. */
function behaviorDocs(program: ts.Program, checker: ts.TypeChecker): BehaviorDoc[] {
  const file = program.getSourceFile(join(ROOT, "src/behaviors.ts"));
  if (!file) throw new Error("docs-data: src/behaviors.ts not found");
  return checker.getExportsOfModule(checker.getSymbolAtLocation(file)!).map((alias): BehaviorDoc => {
    const sym = alias.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(alias) : alias;
    const decl = sym.declarations?.[0];
    if (!decl) throw new Error(`docs-data: no declaration for ${alias.name}`);
    const name = alias.name;
    const description = ts.displayPartsToString(sym.getDocumentationComment(checker)).split(/\n\s*\n/).map(squash).filter(Boolean);
    if (!description.length) throw new Error(`docs-data: ${name} (src/behaviors.ts) has no JSDoc`);
    const base = { name, slug: slugOf(name).replace(/_/g, "-"), description, summary: firstSentence(description[0]), source: relative(ROOT, decl.getSourceFile().fileName) };
    if (ts.isFunctionDeclaration(decl)) {
      const sig = checker.getSignatureFromDeclaration(decl)!;
      return { ...base, kind: name.startsWith("use") ? "hook" : "function", signature: `function ${name}${checker.signatureToString(sig, undefined, ts.TypeFormatFlags.NoTruncation)}` };
    }
    if (ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl)) {
      const fields = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(sym)).map((p) => ({
        name: p.name,
        type: checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl), undefined, ts.TypeFormatFlags.NoTruncation),
        optional: !!(p.flags & ts.SymbolFlags.Optional),
        doc: squash(ts.displayPartsToString(p.getDocumentationComment(checker))),
      }));
      return { ...base, kind: "type", signature: `interface ${name}`, fields };
    }
    return { ...base, kind: "constant", signature: `const ${name}: ${checker.typeToString(checker.getTypeOfSymbolAtLocation(sym, decl))}` };
  });
}

/** llms.txt (https://llmstxt.org): the component list with one-line descriptions and links, at the site root. */
export function llmsTxt(data: DocsData, siteUrl: string): string {
  const lines = [
    "# HorizonUI",
    "",
    "> HorizonUI is an agentic-first tactile design system for IDEs, agent consoles and dense desktop tools; coding agents build with it and agents answer in it through A2UI. React 19: window chrome, dock panels, code surfaces, data grids and a full AI kit on one token set, light and dark, two densities. Built on Tailwind 4 and Radix. Package: @horizonloop/ui (Apache-2.0).",
    "",
    "Every component renders realistic demo content when given no props; passing any data prop switches the demo off. Wrap the app in HorizonProvider.",
    "",
    "Native libraries from https://github.com/horizon-loop/horizon-native: Jetpack Compose for Android and Compose Desktop as the Maven Central artifact com.horizonloop:horizon-compose, and SwiftUI for iOS (product HorizonMobile) and macOS (product HorizonDesktop) as a Swift package from that repo URL.",
    "",
    "Rust on GPUI from https://github.com/horizon-loop/horizon-gpui, by git tag (not on crates.io): horizon = { git = \"https://github.com/horizon-loop/horizon-gpui\", tag = \"v0.4.5\" }; macOS.",
    "",
    "## Docs",
    "",
    `- [Install guide for coding agents](${siteUrl}install.md): find the project's framework, then its steps and versions`,
    `- [Getting started](${siteUrl}docs/index.md): install, HorizonProvider, theming and density, the demo rule, the AI gradient rule`,
    `- [Agent bridge](${siteUrl}docs/agent-bridge.md): let an agent use a HorizonUI page: snapshot, act and query, permissions, WebMCP`,
    `- [Build a component](${siteUrl}docs/build-a-component.md): a component of your own from @horizonloop/ui/behaviors, with HorizonUI's keyboard model, hz tokens and the agent bridge`,
    `- [Everything in one file](${siteUrl}llms-full.txt): getting started, install, every component page and the A2UI instructions`,
    `- [Components as data](${siteUrl}docs/components.json): every component's props, stories, keyboard and native runtimes`,
    `- [Kitchen sink](${siteUrl}kitchensink/): every component, live, light and dark`,
    `- [A2UI catalog](${siteUrl}a2ui/v1/catalog.json): HorizonUI as an A2UI 1.0 catalog for generative UI, with renderers for web (@horizonloop/a2ui), Compose (Android, desktop, iOS), SwiftUI, GPUI and zgx (${siteUrl}a2ui/)`,
    "",
  ];
  for (const g of CATALOG) {
    lines.push(`## ${g.group}`, "", `${g.blurb}`, "");
    for (const c of data.components.filter((x) => x.family === g.group)) {
      lines.push(`- [${c.name}](${siteUrl}docs/components/${c.slug}.md): ${c.summary.replace(/`/g, "")}`);
    }
    lines.push("");
  }
  lines.push("## Behaviors", "", "@horizonloop/ui/behaviors: the hooks HorizonUI's components are built from, for components of your own.", "");
  for (const b of data.behaviors) lines.push(`- [${b.name}](${siteUrl}docs/behaviors/${b.slug}.md): ${b.summary.replace(/`/g, "")}`);
  lines.push("");
  return lines.join("\n");
}
