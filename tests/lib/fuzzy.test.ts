import { fuzzyMatch } from "../../src/lib/fuzzy";

test("subsequence match with ranges", () => {
  const m = fuzzyMatch("isvc", "InvoiceService.kt")!;
  expect(m).not.toBeNull();
  expect(m.ranges[0][0]).toBe(0);
});
test("no match returns null", () => { expect(fuzzyMatch("xyz", "InvoiceService")).toBeNull(); });
test("word-start and consecutive hits score higher", () => {
  expect(fuzzyMatch("rt", "RateTable")!.score).toBeGreaterThan(fuzzyMatch("rt", "carrot")!.score);
});
test("is case-insensitive and merges consecutive hits into one range", () => {
  expect(fuzzyMatch("RATE", "RateTable.kt")!.ranges).toEqual([[0, 4]]);
  expect(fuzzyMatch("rt", "RateTable")!.ranges).toEqual([[0, 1], [4, 5]]);
});
test("empty query matches everything with no ranges", () => {
  expect(fuzzyMatch("", "anything")).toEqual({ score: 0, ranges: [] });
});
test("query longer than the text does not match", () => { expect(fuzzyMatch("abcd", "abc")).toBeNull(); });
test("a match cannot jump into the middle of another word", () => {
  expect(fuzzyMatch("rate", "Reformat Code")).toBeNull();
  expect(fuzzyMatch("rc", "Reformat Code")).not.toBeNull();
});
test("acronym boundary: P in HTMLParser is a word start", () => {
  const m = fuzzyMatch("hp", "HTMLParser")!;
  expect(m.ranges).toEqual([[0, 1], [4, 5]]);
  expect(m.score).toBeGreaterThan(10);
});

test("a single leading capital is not an acronym word (OAuth, IUserRepository)", () => {
  expect(fuzzyMatch("o2c", "OAuth2Client")).not.toBeNull();
  expect(fuzzyMatch("oth", "OAuth")).not.toBeNull();
  expect(fuzzyMatch("ouser", "IUserRepository")).toBeNull(); // 'o' only occurs mid-word; stays rejected by the word rule
  expect(fuzzyMatch("iurepo", "IUserRepository")).not.toBeNull();
  expect(fuzzyMatch("hp", "HTMLParser")!.ranges).toEqual([[0, 1], [4, 5]]);
});
