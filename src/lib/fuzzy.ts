export interface FuzzyMatch {
  score: number;
  /** [start, endExclusive] spans of matched characters, for highlighting. */
  ranges: [number, number][];
}

const isAlnum = (c: string) => /[a-z0-9]/i.test(c);
const isUpper = (c: string) => c !== c.toLowerCase();

/** A word start: the first character, one after a separator, a lower-to-upper camel hump, a letter after a digit, or the last capital of an acronym run before a lowercase letter. */
function wordStart(text: string, i: number) {
  if (i === 0) return true;
  const prev = text[i - 1];
  const c = text[i];
  if (!isAlnum(prev)) return true;
  if (isUpper(c) && !isUpper(prev)) return true;
  const next = text[i + 1];
  // Acronym boundary: the P in HTMLParser (upper after a run of 2+ uppers, followed by lower). A single leading capital
  // (the O in OAuth, the I in IUser) is not a word of its own.
  if (isUpper(c) && isUpper(prev) && i >= 2 && isUpper(text[i - 2]) && next !== undefined && next !== next.toUpperCase()) return true;
  return /[0-9]/.test(prev) && /[a-z]/i.test(c);
}

const WORD_START = 5;
const CONSECUTIVE = 4;
const GAP = 0.05;
const LEAD = 0.01;

/**
 * Case-insensitive subsequence match of `query` in `text`. Score rewards consecutive runs and word-start hits and
 * lightly penalises gaps and late starts; the best-scoring alignment is chosen. After the first character a match may only
 * move into another word on that word's first character. Returns null when no such alignment exists.
 */
export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  const m = q.length;
  const n = t.length;
  if (m === 0) return { score: 0, ranges: [] };
  if (m > n) return null;

  // Word index of each character: a match may only jump into a different word on that word's first character,
  // so "rate" matches RateTable but not "Reformat Code" (the e would be mid-word in Code).
  const starts = Array.from(text, (_, j) => wordStart(text, j));
  const word: number[] = [];
  starts.forEach((s, j) => word.push((j ? word[j - 1] : -1) + (s ? 1 : 0)));

  // best[i][j]: best score with q[i] matched at text[j]; from[i][j]: the text index of q[i-1] in that alignment.
  const best: number[][] = [];
  const from: number[][] = [];
  for (let i = 0; i < m; i++) {
    best.push(new Array<number>(n).fill(-Infinity));
    from.push(new Array<number>(n).fill(-1));
    for (let j = i; j < n; j++) {
      if (t[j] !== q[i]) continue;
      const own = 1 + (starts[j] ? WORD_START : 0);
      if (i === 0) {
        best[i][j] = own - LEAD * j;
        continue;
      }
      for (let k = i - 1; k < j; k++) {
        const prev = best[i - 1][k];
        if (prev === -Infinity) continue;
        if (word[k] !== word[j] && !starts[j]) continue;
        const s = prev + own + (k === j - 1 ? CONSECUTIVE : -GAP * (j - k - 1));
        if (s > best[i][j]) {
          best[i][j] = s;
          from[i][j] = k;
        }
      }
    }
  }

  let end = -1;
  let score = -Infinity;
  for (let j = 0; j < n; j++) {
    if (best[m - 1][j] > score) {
      score = best[m - 1][j];
      end = j;
    }
  }
  if (end < 0) return null;

  const idx: number[] = [];
  for (let i = m - 1, j = end; i >= 0; i--) {
    idx.unshift(j);
    j = from[i][j];
  }
  const ranges: [number, number][] = [];
  for (const j of idx) {
    const last = ranges[ranges.length - 1];
    if (last && last[1] === j) last[1] = j + 1;
    else ranges.push([j, j + 1]);
  }
  return { score, ranges };
}
