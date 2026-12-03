/* A2UI input as agents send it: a JSON array of messages, a single envelope, an object with a `messages` array, or JSONL
 * text (one message per line, the transport A2UI streams over). */

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** The messages in `input`, in order. Throws with the offending line when JSONL text does not parse. */
export function parseMessages(input: unknown): unknown[] {
  if (Array.isArray(input)) return input;
  if (isRecord(input)) return Array.isArray(input.messages) ? input.messages : [input];
  if (typeof input !== "string") throw new Error("A2UI messages must be a JSON array, a message object or JSONL text.");
  const text = input.trim();
  if (!text) throw new Error("No A2UI messages: the input is empty.");
  try {
    return parseMessages(JSON.parse(text));
  } catch (whole) {
    // Not one JSON value: read it as JSONL, so the error can name the line.
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) throw new Error(`A2UI messages are not valid JSON: ${whole instanceof Error ? whole.message : String(whole)}`);
    return lines.flatMap((line, i) => {
      if (!line.trim()) return [];
      try {
        return [JSON.parse(line)];
      } catch (e) {
        throw new Error(`A2UI JSONL line ${i + 1} is not valid JSON: ${e instanceof Error ? e.message : String(e)}`);
      }
    });
  }
}

/** The update a message carries (createSurface, updateComponents…): the key beside `version`. */
export function messageKind(m: unknown): string | undefined {
  return isRecord(m) ? Object.keys(m).find((k) => k !== "version") : undefined;
}
