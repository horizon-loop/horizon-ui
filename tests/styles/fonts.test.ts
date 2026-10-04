import { readFileSync } from "node:fs";

const css = readFileSync("src/styles/fonts.css", "utf8");
const faces = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map((m) => m[1]);

function inRange(range: string, cp: number): boolean {
  return range.split(",").some((part) => {
    const [a, b = a] = part.trim().replace(/^U\+/i, "").split("-");
    return cp >= parseInt(a, 16) && cp <= parseInt(b, 16);
  });
}

function faceFor(family: string, cp: number): string | undefined {
  return faces.find((f) => f.includes(`font-family: "${family}"`) && inRange(/unicode-range: ([^;]+);/.exec(f)![1], cp));
}

test("fonts.css has latin and latin-ext faces for both brand fonts, each with a unicode-range", () => {
  expect(faces).toHaveLength(4);
  for (const f of faces) expect(f).toMatch(/unicode-range: U\+/);
});

test.each(["Inter Variable", "JetBrains Mono Variable"])("%s covers the Romanian and Polish letters in the brand font", (family) => {
  for (const ch of ["ș", "ț", "ă", "î", "â", "Ł", "ł", "ő"]) {
    const cp = ch.codePointAt(0)!;
    expect(faceFor(family, cp), `${family} ${ch} U+${cp.toString(16)}`).toBeTruthy();
  }
  expect(faceFor(family, "A".codePointAt(0)!)).toBeTruthy();
});

test("the latin and latin-ext faces of one family have different data (not the same file twice)", () => {
  const data = faces.filter((f) => f.includes('"Inter Variable"')).map((f) => /base64,([^)]+)\)/.exec(f)![1]);
  expect(new Set(data).size).toBe(2);
});
