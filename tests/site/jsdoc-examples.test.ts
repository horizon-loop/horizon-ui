import { checkJsdocExamples, compileErrors, storyExamples, withExample } from "../../scripts/jsdoc-examples";

/* Every component's JSDoc carries an @example generated from its stories (scripts/jsdoc-examples.ts). A story edited
 * without rerunning the generator leaves a stale example in src/, and an example that uses a name it does not define
 * breaks for whoever copies it (an agent, most often). */
test("every component's JSDoc @example is current, self-contained and compiles", () => {
  const { stale, problems } = checkJsdocExamples();
  expect(problems).toEqual([]);
  expect(stale, "run: npx tsx scripts/jsdoc-examples.ts").toEqual([]);
}, 60_000);

test("an example that uses a name it does not define fails to compile", () => {
  const imports = `import { Tree } from "@horizonloop/ui";`;
  const [missing, defined, notImported] = compileErrors([
    { imports, code: `<Tree aria-label="Project" nodes={PROJECT} />`, from: "test" },
    { imports, code: `const PROJECT = [{ id: "a", label: "a" }];\n\n<Tree aria-label="Project" nodes={PROJECT} />`, from: "test" },
    { imports: "", code: `<Tree aria-label="Project" />`, from: "test" },
  ]);
  expect(missing.join("\n")).toMatch(/Cannot find name 'PROJECT'/);
  expect(defined).toEqual([]);
  expect(notImported.join("\n")).toMatch(/Cannot find name 'Tree'/);
}, 60_000);

test("a story longer than 25 lines is cut down behind a note", () => {
  const rows = Array.from({ length: 30 }, (_, i) => `      <span>Row ${i}</span>`).join("\n");
  const code = `import { Stack } from "@horizonloop/ui";\n\nconst pad = { padding: 16 } as const;\n\nexport const Long = () => (\n  <div style={pad}>\n    <Stack gap={2}>\n${rows}\n    </Stack>\n  </div>\n);\n`;
  const { full, trimmed } = storyExamples("Stack", { id: "Long", title: "Long", code });
  expect(full).toBeUndefined();
  const lines = trimmed!.code.split("\n");
  expect(lines.length).toBeLessThanOrEqual(25);
  expect(lines[0]).toBe("// see the docs page for the full example");
  expect(lines[1]).toBe("<Stack gap={2}>");
  expect(lines[2]).toBe("  <span>Row 0</span>");
  expect(lines.at(-1)).toBe("</Stack>");
});

test("regenerating replaces the earlier example instead of adding one", () => {
  const url = "https://horizonui.dev/docs/components/stack.md";
  const once = withExample("/** Vertical stack. */", "", "<Stack />", url);
  expect(withExample(once, "", "<Stack gap={2} />", url)).toBe(withExample("/** Vertical stack. */", "", "<Stack gap={2} />", url));
  expect(once.match(/@example/g)).toHaveLength(1);
});
