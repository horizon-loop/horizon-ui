import { highlight, SYNTAX_CLASS } from "../../src/lib/highlight";
import type { Language } from "../../src/lib/highlight";

test("kotlin keywords, strings, numbers, comments", () => {
  const [l1, l2] = highlight('val x = "hi" // c\nfun post(a: Int) = 42', "kotlin");
  expect(l1.tokens.find((t) => t.text === "val")!.kind).toBe("keyword");
  expect(l1.tokens.find((t) => t.text === '"hi"')!.kind).toBe("string");
  expect(l1.tokens.find((t) => t.text.startsWith("//"))!.kind).toBe("comment");
  expect(l2.tokens.find((t) => t.text === "post")!.kind).toBe("function");
  expect(l2.tokens.find((t) => t.text === "Int")!.kind).toBe("type");
  expect(l2.tokens.find((t) => t.text === "42")!.kind).toBe("number");
});

test("diff language marks add/remove lines", () => {
  const lines = highlight("+ added\n- removed\n  same", "diff");
  expect(lines.map((l) => l.diff)).toEqual(["add", "remove", undefined]);
});

test("round-trips text", () => {
  const src = "const a = 1;\nconsole.log(a)";
  expect(highlight(src, "typescript").map((l) => l.tokens.map((t) => t.text).join("")).join("\n")).toBe(src);
});

const SAMPLES: Record<Language, string> = {
  kotlin: '@Service\nclass A(private val r: RateTable) {\n    /** doc\n     * more */\n    fun post(x: Int): String = "a\\"b" // tail\n    const val MAX_MINOR = 50_000\n}\n',
  typescript: 'export const f = async (a: number): Promise<void> => {\n  /* block\n  comment */ return `t ${a}`;\n};\n',
  tsx: 'export function A() {\n  return <div className="x">{n < 3 ? <B.C /> : null}</div>;\n}',
  javascript: "let a = 0x1f; // c\nfunction g() { return a.b(1.5e3) }\n",
  python: '@dec\ndef f(x):\n    """doc\n    string"""\n    return x  # c\n',
  go: 'package main\n\nfunc main() {\n\tfmt.Println("hi", 3)\n}\n',
  rust: '#[derive(Debug)]\nstruct A { v: u32 }\nfn main() { let s = "x"; /// d\n}\n',
  json: '{\n  "a": [1, 2.5, true, null],\n  "b": "c"\n}\n',
  bash: 'echo "$HOME" # c\nif [ -f x ]; then ls --all; fi\n',
  diff: "@@ -1,2 +1,2 @@\n- a\n+ b\n c\n",
  plain: "just some text\n\twith tabs  and  spaces\r\nand crlf",
};

test.each(Object.keys(SAMPLES) as Language[])("%s round-trips exactly and never emits empty tokens", (lang) => {
  const lines = highlight(SAMPLES[lang], lang);
  expect(lines.map((l) => l.tokens.map((t) => t.text).join("")).join("\n")).toBe(SAMPLES[lang]);
  expect(lines.flatMap((l) => l.tokens).every((t) => t.text.length > 0 && !t.text.includes("\n"))).toBe(true);
});

test("multi-line block comments and doc comments keep their kind on every line", () => {
  const lines = highlight("/** a\n * b */\n/* c\n d */\nx", "kotlin");
  expect(lines[0].tokens[0].kind).toBe("doc");
  expect(lines[1].tokens[0].kind).toBe("doc");
  expect(lines[2].tokens[0].kind).toBe("comment");
  expect(lines[3].tokens[0].kind).toBe("comment");
  expect(lines[4].tokens[0].kind).toBeUndefined();
});

test("kinds: annotation, constant, field, operator, tag, json keys, bash variables", () => {
  const kt = highlight("@Service\nconst val MAX_MINOR = a.rates + 1\ntrue", "kotlin");
  expect(kt[0].tokens[0].kind).toBe("annotation");
  expect(kt[1].tokens.find((t) => t.text === "MAX_MINOR")!.kind).toBe("constant");
  expect(kt[1].tokens.find((t) => t.text === "rates")!.kind).toBe("field");
  expect(kt[1].tokens.find((t) => t.text === "+")!.kind).toBe("operator");
  expect(kt[2].tokens[0].kind).toBe("constant");
  const tsx = highlight("<Panel open>x</Panel>", "tsx");
  expect(tsx[0].tokens[0].kind).toBe("tag");
  const js = highlight('{"a": 1}', "json");
  expect(js[0].tokens.find((t) => t.text === '"a"')!.kind).toBe("field");
  const sh = highlight("echo $HOME", "bash");
  expect(sh[0].tokens.find((t) => t.text === "$HOME")!.kind).toBe("constant");
});

test("an unterminated string does not swallow the next line", () => {
  const [a, b] = highlight('val s = "oops\nval t = 1', "kotlin");
  expect(a.tokens.some((t) => t.kind === "string")).toBe(false);
  expect(b.tokens[0].kind).toBe("keyword");
});

test("unclosed quotes stay linear and the text round-trips (ReDoS guard)", () => {
  const hostile = ['"\\', "'\\", "`\\"].map((u) => u.repeat(40_000));
  for (const lang of ["typescript", "kotlin", "python", "go", "rust", "json", "bash"] as const) {
    for (const code of hostile) {
      const t = performance.now();
      const lines = highlight(code, lang);
      expect(performance.now() - t, `${lang} ${code.slice(0, 2)}`).toBeLessThan(250);
      expect(lines.map((l) => l.tokens.map((x) => x.text).join("")).join("\n")).toBe(code);
    }
  }
  const [l] = highlight('x = "a" + \'b', "typescript");
  expect(l.tokens.find((t) => t.text === '"a"')!.kind).toBe("string");
});

test("SYNTAX_CLASS maps every kind to a syntax token class", () => {
  expect(SYNTAX_CLASS.plain).toBe("text-hz-fg");
  expect(SYNTAX_CLASS.keyword).toBe("text-hz-syn-keyword");
  expect(Object.values(SYNTAX_CLASS).filter((c) => c.startsWith("text-hz-syn-")).length).toBe(12);
});

test("bash: # inside $#, ${#x} and mid-word is not a comment; a real comment still is", () => {
  const [l] = highlight("echo $# ${#a[@]} a#b # real", "bash");
  expect(l.tokens.filter((t) => t.kind === "comment").map((t) => t.text)).toEqual(["# real"]);
  expect(l.tokens.find((t) => t.text === "$#")!.kind).toBe("constant");
  expect(l.tokens.find((t) => t.text === "${#a[@]}")!.kind).toBe("constant");
  expect(l.tokens.map((t) => t.text).join("")).toBe("echo $# ${#a[@]} a#b # real");
});
