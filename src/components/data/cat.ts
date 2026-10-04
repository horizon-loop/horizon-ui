/* Categorical colour names shared by Tag, ResourceChip and Avatar. Literal map: Tailwind must see every class spelled out. */
export type CatColor = "cat-1" | "cat-2" | "cat-3" | "cat-4" | "cat-5" | "cat-6" | "cat-7" | "cat-8";

export const CAT_COLORS: CatColor[] = ["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"];

export const CAT_BG: Record<CatColor, string> = {
  "cat-1": "bg-hz-cat-1",
  "cat-2": "bg-hz-cat-2",
  "cat-3": "bg-hz-cat-3",
  "cat-4": "bg-hz-cat-4",
  "cat-5": "bg-hz-cat-5",
  "cat-6": "bg-hz-cat-6",
  "cat-7": "bg-hz-cat-7",
  "cat-8": "bg-hz-cat-8",
};

/* Text on a solid categorical fill (rulings R48, R49): the on-fill token is >= 4.5:1 on every fill in both themes.
 * A theme token, never a dark: variant. Status and AI fills take theirs from FILL_TEXT in lib/tone. */
const ON_FILL = "text-hz-on-fill";

export const CAT_TEXT: Record<CatColor, string> = {
  "cat-1": ON_FILL,
  "cat-2": ON_FILL,
  "cat-3": ON_FILL,
  "cat-4": ON_FILL,
  "cat-5": ON_FILL,
  "cat-6": ON_FILL,
  "cat-7": ON_FILL,
  "cat-8": ON_FILL,
};

/** Initials from the first and last word, splitting on anything that is not a letter or digit. "payments-service" -> "PS". */
export function initials(name: string) {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}
