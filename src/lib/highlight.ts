/* A small original tokenizer for demos and code blocks. One regex per language family classifies comments, strings,
 * numbers, annotations and words; it is not a parser. Every character of the input lands in exactly one token, so the
 * text always round-trips. */

export type SyntaxKind = "plain" | "keyword" | "string" | "number" | "comment" | "doc" | "function" | "type" | "constant" | "field" | "annotation" | "operator" | "tag";
export interface CodeToken { text: string; kind?: SyntaxKind }
export interface CodeLine { tokens: CodeToken[]; marker?: "added" | "modified" | "deleted"; diff?: "add" | "remove"; ghost?: string }
export type Language = "kotlin" | "typescript" | "tsx" | "javascript" | "python" | "go" | "rust" | "json" | "bash" | "diff" | "plain";

/** Literal class per kind (Tailwind must see every class spelled out). */
export const SYNTAX_CLASS: Record<SyntaxKind, string> = {
  plain: "text-hz-fg",
  keyword: "text-hz-syn-keyword",
  string: "text-hz-syn-string",
  number: "text-hz-syn-number",
  comment: "text-hz-syn-comment",
  doc: "text-hz-syn-doc",
  function: "text-hz-syn-function",
  type: "text-hz-syn-type",
  constant: "text-hz-syn-constant",
  field: "text-hz-syn-field",
  annotation: "text-hz-syn-annotation",
  operator: "text-hz-syn-operator",
  tag: "text-hz-syn-tag",
};

const words = (s: string) => new Set(s.split(" "));

interface Grammar {
  keywords: Set<string>;
  constants: Set<string>;
  /** Source of the comment alternatives, doc comment first. */
  doc?: string;
  comment: string;
  string: string;
  /** The same quotes left unclosed: consumed (as plain text) as far as the closed form scanned, so no later quote rescans it. */
  open: string;
  annotation?: string;
  tag?: boolean;
  variable?: boolean;
  /** Treat `"key":` in JSON as a field. */
  jsonKeys?: boolean;
}

const SLASH_COMMENT = String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`;
const SLASH_DOC = String.raw`\/\*\*[\s\S]*?(?:\*\/|$)`;
const DQ = String.raw`"(?:\\.|[^"\\\n])*"`;
const SQ = String.raw`'(?:\\.|[^'\\\n])*'`;
const BT = String.raw`\`(?:\\.|[^\`\\])*\``;
/* Unclosed forms of DQ / SQ / BT. Once a closed string fails from a quote, every later quote of that kind up to the same
 * point fails the same way, so consuming that span keeps tokenizing linear (a line of `"\"\"\…` was quadratic). */
const DQ_OPEN = String.raw`"(?:\\.|[^"\\\n])*`;
const SQ_OPEN = String.raw`'(?:\\.|[^'\\\n])*`;
const BT_OPEN = String.raw`\`(?:\\.|[^\`\\])*`;

const C_LIKE = { comment: SLASH_COMMENT, doc: SLASH_DOC };

const GRAMMARS: Record<Exclude<Language, "diff" | "plain">, Grammar> = {
  kotlin: {
    ...C_LIKE,
    keywords: words("package import class interface object fun val var if else when for while do return break continue is in as try catch finally throw private public protected internal override open abstract sealed data enum companion const suspend inline init constructor typealias by where lateinit"),
    constants: words("true false null this super it"),
    string: `"""[\\s\\S]*?(?:"""|$)|${DQ}|${SQ}`,
    open: `${DQ_OPEN}|${SQ_OPEN}`,
    annotation: String.raw`@[A-Za-z_][\w.]*`,
  },
  typescript: {
    ...C_LIKE,
    keywords: words("import export from default const let var function return if else for while do switch case break continue new class extends implements interface type enum async await try catch finally throw typeof instanceof in of as public private protected readonly static abstract declare namespace void yield"),
    constants: words("true false null undefined this super NaN Infinity"),
    string: `${DQ}|${SQ}|${BT}`,
    open: `${DQ_OPEN}|${SQ_OPEN}|${BT_OPEN}`,
    annotation: String.raw`@[A-Za-z_][\w.]*`,
  },
  tsx: {
    ...C_LIKE,
    keywords: words("import export from default const let var function return if else for while do switch case break continue new class extends implements interface type enum async await try catch finally throw typeof instanceof in of as public private protected readonly static abstract declare namespace void yield"),
    constants: words("true false null undefined this super NaN Infinity"),
    string: `${DQ}|${SQ}|${BT}`,
    open: `${DQ_OPEN}|${SQ_OPEN}|${BT_OPEN}`,
    tag: true,
  },
  javascript: {
    ...C_LIKE,
    keywords: words("import export from default const let var function return if else for while do switch case break continue new class extends async await try catch finally throw typeof instanceof in of static yield void delete"),
    constants: words("true false null undefined this super NaN Infinity"),
    string: `${DQ}|${SQ}|${BT}`,
    open: `${DQ_OPEN}|${SQ_OPEN}|${BT_OPEN}`,
  },
  python: {
    keywords: words("def class return if elif else for while in not and or is import from as with try except finally raise pass break continue lambda yield async await global nonlocal del assert"),
    constants: words("True False None self cls"),
    comment: String.raw`#[^\n]*`,
    string: `"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|${DQ}|${SQ}`,
    open: `${DQ_OPEN}|${SQ_OPEN}`,
    annotation: String.raw`@[A-Za-z_][\w.]*`,
  },
  go: {
    ...C_LIKE,
    keywords: words("package import func return if else for range switch case default break continue go defer select chan map struct interface type var const fallthrough goto"),
    constants: words("true false nil iota"),
    string: `${DQ}|${BT}|'(?:\\\\.|[^'\\\\\\n])+'`,
    open: `${DQ_OPEN}|${BT_OPEN}|${SQ_OPEN}`,
  },
  rust: {
    comment: SLASH_COMMENT,
    doc: String.raw`\/\/\/[^\n]*|\/\*\*[\s\S]*?(?:\*\/|$)`,
    keywords: words("fn let mut const static struct enum impl trait pub use mod crate super match if else for while loop return break continue as in ref move async await unsafe where type dyn"),
    constants: words("true false None Some Ok Err self Self"),
    string: DQ,
    open: DQ_OPEN,
    annotation: String.raw`#!?\[[^\]\n]*\]`,
  },
  json: {
    keywords: new Set(),
    constants: words("true false null"),
    comment: String.raw`\/\/[^\n]*`,
    string: DQ,
    open: DQ_OPEN,
    jsonKeys: true,
  },
  bash: {
    keywords: words("if then else elif fi for while until do done case esac in function return exit export local source echo cd set unset"),
    constants: new Set(),
    // A # starts a comment only at the start of a word; `$#`, `${#x}` and `a#b` are not comments.
    comment: String.raw`(?<![^\s;|&(])#[^\n]*`,
    string: `${DQ}|${SQ}`,
    open: `${DQ_OPEN}|${SQ_OPEN}`,
    variable: true,
  },
};

const NUMBER = String.raw`0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[fFLuUdD]?`;
const OPERATOR = String.raw`[+\-*/%=<>!&|^~?:]+`;

const compiled = new Map<string, RegExp>();
function regexFor(lang: keyof typeof GRAMMARS): RegExp {
  let re = compiled.get(lang);
  if (re) return re;
  const g = GRAMMARS[lang];
  const parts: string[] = [];
  if (g.doc) parts.push(`(?<doc>${g.doc})`);
  parts.push(`(?<comment>${g.comment})`);
  parts.push(`(?<string>${g.string})`);
  parts.push(`(?<open>${g.open})`);
  if (g.annotation) parts.push(`(?<annotation>${g.annotation})`);
  if (g.tag) parts.push(String.raw`(?<tag><\/?[A-Za-z][\w.]*)`);
  if (g.variable) parts.push(String.raw`(?<variable>\$\{[^}\n]*\}|\$\w+|\$[#?$!@*-])`);
  parts.push(`(?<number>\\b(?:${NUMBER}))`);
  parts.push(String.raw`(?<word>[A-Za-z_$][\w$]*)`);
  parts.push(`(?<op>${OPERATOR})`);
  parts.push(String.raw`(?<space>\s+)`);
  parts.push(String.raw`(?<other>[\s\S])`);
  re = new RegExp(parts.join("|"), "g");
  compiled.set(lang, re);
  return re;
}

function classify(word: string, g: Grammar, prev: string, next: string): SyntaxKind | undefined {
  if (g.keywords.has(word)) return "keyword";
  if (g.constants.has(word) || /^[A-Z][A-Z0-9_]+$/.test(word)) return "constant";
  if (/^[A-Z]/.test(word)) return "type";
  if (next === "(") return "function";
  if (prev === ".") return "field";
  return undefined;
}

function tokenize(code: string, lang: keyof typeof GRAMMARS): CodeToken[] {
  const g = GRAMMARS[lang];
  const out: CodeToken[] = [];
  let prev = "";
  for (const m of code.matchAll(regexFor(lang))) {
    const text = m[0];
    const gr = m.groups!;
    let kind: SyntaxKind | undefined;
    if (gr.doc !== undefined) kind = "doc";
    else if (gr.comment !== undefined) kind = "comment";
    else if (gr.string !== undefined) {
      kind = g.jsonKeys && /^\s*:/.test(code.slice(m.index! + text.length)) ? "field" : "string";
    } else if (gr.annotation !== undefined) kind = "annotation";
    else if (gr.tag !== undefined) kind = "tag";
    else if (gr.variable !== undefined) kind = "constant";
    else if (gr.number !== undefined) kind = "number";
    else if (gr.word !== undefined) kind = classify(text, g, prev, code[m.index! + text.length] ?? "");
    else if (gr.op !== undefined) kind = "operator";
    if (gr.space === undefined) prev = text[text.length - 1];
    const last = out[out.length - 1];
    // Merge runs of plain text (whitespace, punctuation) into one token.
    if (kind === undefined && last && last.kind === undefined) last.text += text;
    else out.push(kind === undefined ? { text } : { text, kind });
  }
  return out;
}

/** Splits tokens at newlines so each token belongs to one line; empty pieces are dropped. */
function toLines(tokens: CodeToken[]): CodeLine[] {
  const lines: CodeLine[] = [{ tokens: [] }];
  for (const t of tokens) {
    const parts = t.text.split("\n");
    parts.forEach((piece, i) => {
      if (i > 0) lines.push({ tokens: [] });
      if (piece) lines[lines.length - 1].tokens.push(t.kind === undefined ? { text: piece } : { text: piece, kind: t.kind });
    });
  }
  return lines;
}

function diffLines(code: string): CodeLine[] {
  return code.split("\n").map((text): CodeLine => {
    const line: CodeLine = { tokens: text ? [text.startsWith("@@") ? { text, kind: "keyword" } : { text }] : [] };
    if (text.startsWith("+") && !text.startsWith("+++")) line.diff = "add";
    else if (text.startsWith("-") && !text.startsWith("---")) line.diff = "remove";
    return line;
  });
}

/** Tokenizes `code` into lines of classified tokens. Concatenating all token text with newlines gives back `code` exactly. */
export function highlight(code: string, language: Language): CodeLine[] {
  if (language === "diff") return diffLines(code);
  if (language === "plain") return code.split("\n").map((text) => ({ tokens: text ? [{ text }] : [] }));
  return toLines(tokenize(code, language));
}
