/* act({ steps }): checks the call's shape, then runs each step in order: resolve its component, check its arguments, ask
 * `allow` (a step with `confirm` needs a person), call the component's action with source "agent", and check that a `set`
 * took. The first failure stops the call; earlier steps stay applied. */
import type { Bridge } from "./createAgent";
import { confirmOf } from "./marks";
import { hasWords, norm, textOf, words } from "./names";
import { REDACTED, redactValue, scrub } from "./redact";
import { closing, lookClosed, resolve } from "./resolve";
import { stateOf, values, view, visibleViews, type View } from "./snapshot";
import type { ActResult, AgentAction, AgentChange, AgentItem, AgentStep, StepResult } from "./types";

const STEP_KEYS: Record<string, true> = { ref: true, action: true, args: true };
const TAKE_MS = 1000;
const SETTLE_MS = 1500;

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const same = (a: unknown, b: unknown) => Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
const quote = (v: unknown) => (typeof v === "string" ? `"${v}"` : JSON.stringify(v));

/** What's wrong with the call's shape, before any step runs. */
function shapeError(input: unknown): string | undefined {
  const example = '{ "steps": [{ "ref": "…", "action": "…", "args": […] }] }';
  if (!input || typeof input !== "object" || !Array.isArray((input as { steps?: unknown }).steps)) return `act takes ${example}. No step ran.`;
  const steps = (input as { steps: unknown[] }).steps;
  for (const [i, step] of steps.entries()) {
    if (!step || typeof step !== "object") return `steps[${i}] isn't an object: a step is { "ref": "…", "action": "…", "args": […] }. No step ran.`;
    const s = step as Record<string, unknown>;
    const extra = Object.keys(s).find((k) => !STEP_KEYS[k]);
    if (extra) return `steps[${i}] has "${extra}", which a step doesn't take: a step is { "ref": "…", "action": "…", "args": […] }.${extra === "value" ? ' A value goes in "args", like "args": ["Atlas"].' : ""} No step ran.`;
    if (typeof s.ref !== "string" || !s.ref) return `steps[${i}] needs "ref": a ref, a label, row text or a kind. No step ran.`;
    if (typeof s.action !== "string" || !s.action) return `steps[${i}] needs "action", like "setValue" or "press". No step ran.`;
    if (s.args !== undefined && !Array.isArray(s.args)) return `steps[${i}] has "args" that isn't a list: write "args": [${JSON.stringify(s.args)}]. No step ran.`;
    if ((s.action.startsWith("set") || s.action === "expect") && !(s.args as unknown[] | undefined)?.length) return `steps[${i}] ${s.action} needs its value in "args". No step ran.`;
  }
  return undefined;
}

/** The item an argument names: its exact value, else its label regardless of case and accents. */
function pickItem(items: AgentItem[], arg: unknown, what: string): AgentItem | string {
  const pick = matchItem(items, arg, what);
  // A disabled choice is one a person can't make either.
  return typeof pick !== "string" && pick.disabled ? `${quote(pick.label)} is disabled in ${what}.` : pick;
}

function matchItem(items: AgentItem[], arg: unknown, what: string): AgentItem | string {
  const text = String(arg);
  const byValue = items.find((it) => it.value === text);
  if (byValue) return byValue;
  const byLabel = items.filter((it) => norm(it.label) === norm(text));
  if (byLabel.length === 1) return byLabel[0];
  if (byLabel.length > 1) return `${quote(text)} is the label of ${byLabel.length} items of ${what}: use a value (${byLabel.map((it) => it.value).join(", ")}).`;
  const loose = items.filter((it) => hasWords(it.label, words(text)));
  if (loose.length === 1) return loose[0];
  return `${what} has no item ${quote(text)}. Items: ${items.map((it) => it.label).join(", ")}.`;
}

/** Checks and converts a step's arguments to the kinds the manifest gives its action. */
function coerce(v: View, action: string, args: unknown[], name: string): unknown[] | string {
  const kinds = v.manifest?.actions[action];
  if (!kinds) return args;
  const out: unknown[] = [];
  for (const [i, spec] of kinds.entries()) {
    const optional = spec.endsWith("?");
    const kind = spec.replace("?", "");
    if (i >= args.length) {
      if (optional) break;
      return `${action} on ${name} takes ${kinds.length} argument${kinds.length > 1 ? "s" : ""} (${kinds.join(", ")}).`;
    }
    const arg = args[i];
    switch (kind) {
      case "boolean":
        if (typeof arg !== "boolean") return `${action} on ${name} takes true or false, not ${quote(arg)}.`;
        out.push(arg);
        break;
      case "number": {
        const n = typeof arg === "number" ? arg : typeof arg === "string" && /^-?\d+(\.\d+)?/.test(arg.trim()) && !/^-?\d{1,3}(,\d{3})+/.test(arg.trim()) ? parseFloat(arg) : NaN;
        if (!Number.isFinite(n)) return `${action} on ${name} takes a number, not ${quote(arg)}.`;
        const { min, max } = (v.spec.extra ?? {}) as { min?: number; max?: number };
        if ((min != null && n < min) || (max != null && n > max)) return `${action} on ${name} takes a number from ${min ?? "-∞"} to ${max ?? "∞"}, not ${n}.`;
        out.push(n);
        break;
      }
      case "string":
        if (typeof arg !== "string" && typeof arg !== "number") return `${action} on ${name} takes text, not ${quote(arg)}.`;
        out.push(String(arg));
        break;
      case "stringList":
        if (!Array.isArray(arg) || arg.some((x) => typeof x !== "string")) return `${action} on ${name} takes a list of text, like ["a", "b"].`;
        if (v.items?.length) {
          // A list of choices (a question's options, a grid's rows): each by value or label.
          const picks: string[] = [];
          for (const x of arg as string[]) {
            const pick = pickItem(v.items, x, name);
            if (typeof pick === "string") return pick;
            picks.push(pick.value);
          }
          out.push(picks);
        } else out.push(arg);
        break;
      case "item": {
        const items = v.items ?? [];
        const pick = pickItem(items, arg, name);
        if (typeof pick === "string") return pick;
        out.push(pick.value);
        break;
      }
      case "text": {
        if (typeof arg !== "string") return `${action} on ${name} takes a button's text, not ${quote(arg)}.`;
        const items = v.items;
        if (items?.length) {
          const pick = pickItem(items, arg, name);
          if (typeof pick === "string") return pick;
          out.push(pick.value);
        } else out.push(arg);
        break;
      }
    }
  }
  return out;
}

/** `expect`: the component's value, checked state or row text is what the step says, now. */
function expectation(v: View, arg: unknown, name: string): string | undefined {
  if (v.secret) return `${name} is private: it can't be checked.`;
  const state = v.spec.state ?? {};
  for (const key of ["value", "checked"]) {
    if (!(key in state)) continue;
    const now = state[key];
    if (same(now, arg)) return undefined;
    const item = v.items?.find((it) => it.value === now);
    if (item && typeof arg === "string" && norm(item.label) === norm(arg)) return undefined;
    return `${name} is ${quote(item?.label ?? now)}, not ${quote(arg)}.`;
  }
  if (typeof arg === "string" && v.row && hasWords(v.row, words(arg))) return undefined;
  if (typeof arg === "string" && v.label && hasWords(v.label, words(arg))) return undefined;
  return `${name} is ${quote(v.row ?? v.label ?? v.spec.kind)}, not ${quote(arg)}.`;
}

/** A press by text inside an overlay (a dialog's Delete) carries that button's marks and guard: pressing it through the
 * dialog needs the same person as pressing it directly. */
function innerConfirm(bridge: Bridge, v: View, text: string): string | undefined {
  if (!v.spec.overlay || !v.el) return undefined;
  const button = [...v.el.querySelectorAll("button")].find((b) => norm(textOf(b) || b.getAttribute("aria-label") || "") === norm(text));
  if (!button) return undefined;
  const registered = [...bridge.entries.values()].map((e) => view(bridge, e)).find((x) => x.el === button);
  return confirmOf(button, registered?.spec ?? { kind: "", element: () => button, actions: {} }, bridge.guards);
}

export type Allow = NonNullable<Bridge["options"]["allow"]>;
/** A person's answer through AgentConfirm: `always` lets the same step run again without asking. */
export interface Answer { allowed: boolean; note?: string; always?: boolean }
/** Asks a person through a mounted AgentConfirm. */
export type Confirmer = (action: AgentAction, signal: AbortSignal) => Promise<Answer>;

/** Decides a resolved action: the bridge's `allow`, then the caller's (registerTools'), each bounded by the bridge's timeout
 * and the call's signal. Without any `allow`, a step with `confirm` goes to a mounted AgentConfirm, else it needs a person.
 * Returns an error message, or nothing when allowed. */
export async function decide(bridge: Bridge, action: AgentAction, outer?: AbortSignal, extra?: Allow): Promise<string | undefined> {
  const asks: ((signal: AbortSignal) => Promise<Answer>)[] = [];
  for (const allow of [bridge.options.allow, extra]) {
    if (allow) asks.push(async (signal) => ({ allowed: (await allow(action, { signal })) === true }));
  }
  if (!asks.length && action.confirm) {
    const confirmer = [...bridge.confirmers].at(-1);
    if (!confirmer) return `Needs a person: ${action.confirm} Tell them what this step does and let them do it or approve it.`;
    asks.push((signal) => confirmer(action, signal));
  }
  for (const ask of asks) {
    const controller = new AbortController();
    const stop = () => controller.abort();
    outer?.addEventListener("abort", stop, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, bridge.timeout);
    try {
      const aborted = new Promise<"aborted">((resolve) => controller.signal.addEventListener("abort", () => resolve("aborted"), { once: true }));
      const answer = await Promise.race([ask(controller.signal), aborted]);
      if (answer === "aborted") return timedOut ? `Nobody answered in time: ${action.action} on ${action.label ?? action.ref} didn't run.` : "Cancelled.";
      if (!answer.allowed) {
        const note = answer.note ? ` They said: ${answer.note}` : "";
        return action.confirm ? `Needs a person: ${action.confirm} The person said no.${note}` : `Not allowed: ${action.action} on ${action.label ?? action.ref} was refused.${note}`;
      }
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener("abort", stop);
    }
  }
  return undefined;
}

/** Waits until a set took (React commits on its own schedule), up to about a second. */
async function took(bridge: Bridge, v: View, key: string, expected: unknown): Promise<boolean> {
  const start = Date.now();
  for (;;) {
    const now = view(bridge, v.entry).spec.state?.[key];
    if (same(now, expected)) return true;
    if (!bridge.entries.has(v.entry.node) || Date.now() - start > TAKE_MS) return false;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const label = (v: View) => `${v.label ?? v.spec.kind} (${v.entry.ref})`;

/** Each set action's state key, and the value it should hold after the step. */
function expected(v: View, action: string, args: unknown[]): [string, unknown] | undefined {
  const m = /^set([A-Z]\w*)$/.exec(action);
  if (m) return [m[1][0].toLowerCase() + m[1].slice(1), args[0]];
  if (action === "clear" && v.spec.state && "value" in v.spec.state) return ["value", Array.isArray(v.spec.state.value) ? [] : ""];
  const list = v.spec.state?.value;
  if (Array.isArray(list) && (action === "open" || action === "close") && typeof args[0] === "string") {
    const next = action === "open" ? [...new Set([...list, args[0]])] : list.filter((x) => x !== args[0]);
    return ["value", next];
  }
  return undefined;
}

export async function act(bridge: Bridge, input: { steps: AgentStep[] }, signal?: AbortSignal, extra?: Allow): Promise<ActResult> {
  const shape = shapeError(input);
  if (shape) return { ok: false, error: { step: 0, message: shape }, steps: [], values: values(bridge, visibleViews(bridge)) };
  const steps: StepResult[] = [];
  const touched = new Set<string>();
  const start = new Set([...bridge.entries.values()].map((e) => e.ref));
  const openRefs = new Set<string>();
  const secrets: unknown[] = [];

  const finish = (error?: { step: number; message: string }): ActResult => {
    const vs = visibleViews(bridge);
    for (const v of vs) if (v.secret) secrets.push(v.spec.state?.value);
    const now = new Map(vs.map((v) => [v.entry.ref, v]));
    const result: ActResult = { ok: !error, steps, values: values(bridge, vs, touched) };
    if (error) result.error = { step: error.step, message: scrub(error.message, secrets) };
    const open = [...openRefs].filter((ref) => now.get(ref)?.spec.state?.open === true).map((ref) => `${ref} ${now.get(ref)!.label ?? now.get(ref)!.spec.kind}`);
    if (open.length) result.open = open;
    const appeared = vs.filter((v) => !start.has(v.entry.ref)).map((v) => `${v.entry.ref} ${v.label ?? v.spec.kind}`);
    if (appeared.length) result.appeared = appeared.length > 10 ? [...appeared.slice(0, 10), `and ${appeared.length - 10} more`] : appeared;
    return result;
  };

  for (const [i, step] of input.steps.entries()) {
    const fail = (message: string) => {
      const left = input.steps.length - i - 1;
      return finish({ step: i, message: `${message}${i > 0 ? ` Steps before it stay done.` : ""}${left > 0 ? ` ${left} step${left > 1 ? "s" : ""} after it didn't run.` : ""}` });
    };
    if (signal?.aborted) return fail("Cancelled.");
    // Before the step: what it opens to reach its component counts among its changes.
    const shownBefore = visibleViews(bridge);
    const before = new Map(shownBefore.map((x) => [x.entry.ref, stateOf(x)]));
    // A change carries the label the component had before the step: a closing dialog's title may empty as it closes.
    const labelBefore = new Map(shownBefore.map((x) => [x.entry.ref, x.label]));
    const rowsBefore = new Map(shownBefore.map((x) => [x.entry.ref, x.row]));
    const beforeRefs = new Set([...bridge.entries.values()].map((e) => `${e.ref} ${e.last?.label ?? e.last?.component ?? ""}`.trim()));
    let found = resolve(bridge, step);
    // What an earlier step revealed or closed may still be on its way (a closing dialog keeps the page aria-hidden until
    // its exit animation ends): look again for a moment before failing.
    for (const until = Date.now() + SETTLE_MS; "error" in found && !found.ambiguous && closing(bridge) && Date.now() < until;) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      found = resolve(bridge, step);
    }
    if ("error" in found && !found.ambiguous && !found.hidden) {
      const behind = await lookClosed(bridge, step, (a) => decide(bridge, a, signal, extra), found.error);
      if (typeof behind === "string") return fail(behind);
      found = behind;
    }
    if ("error" in found) return fail(found.error);
    const { v } = found;
    // setValue with a button's text on a component that only has buttons (a row's menu) is a press of that button.
    const action = found.action === "setValue" && !v.actions.includes("setValue") && v.actions.includes("press") && found.args.length ? "press" : found.action;
    const name = label(v);
    if (action !== "expect" && v.manifest?.person) return fail(`Needs a person: ${name} is a person's decision. An agent reads it; it can't answer it.`);
    if (action !== "expect" && !v.actions.includes(action)) {
      return fail(v.actions.length ? `${name} takes ${v.actions.join(", ")}, not ${action}.` : `${name} is ${v.spec.disabled ? "disabled" : "read-only"}: it takes no actions.`);
    }
    if (v.secret) secrets.push(v.spec.state?.value, ...found.args);
    if (action === "expect") {
      const wrong = expectation(v, found.args[0], name);
      if (wrong) return fail(wrong);
      steps.push({ step: i, ref: v.entry.ref });
      continue;
    }
    const args = coerce(v, action, found.args, name);
    if (typeof args === "string") return fail(args);
    const request: AgentAction = { ref: v.entry.ref, component: v.spec.kind, action, args: v.secret ? args.map(redactValue) : args };
    if (v.label) request.label = v.label;
    const confirm = [v.confirm, action === "press" && typeof args[0] === "string" ? innerConfirm(bridge, v, args[0]) : undefined].filter(Boolean).join("; ");
    if (confirm) request.confirm = confirm;
    const refused = await decide(bridge, request, signal, extra);
    if (refused) return fail(refused);

    bridge.acting.add(v.entry.node);
    let result: unknown;
    try {
      result = await (v.run[action] as (...a: unknown[]) => unknown)(...args);
    } catch (error) {
      bridge.acting.delete(v.entry.node);
      return fail(`${action} on ${name} failed: ${(error as Error)?.message ?? String(error)}`);
    }
    await tick();
    await tick();
    const want = expected(v, action, args);
    if (want && !v.secret && !(await took(bridge, v, want[0], want[1]))) {
      bridge.acting.delete(v.entry.node);
      const still = view(bridge, v.entry).spec.state?.[want[0]];
      return fail(`${action} on ${name} didn't take: it is still ${quote(still)}.`);
    }
    bridge.acting.delete(v.entry.node);
    touched.add(v.entry.ref);
    if (v.spec.state && "open" in v.spec.state) openRefs.add(v.entry.ref);

    const after = visibleViews(bridge);
    const changes: AgentChange[] = [];
    const change = (x: View, key: string, value: unknown) => {
      const name = labelBefore.get(x.entry.ref) ?? x.label;
      changes.push({ ref: x.entry.ref, component: x.spec.kind, key, value, ...(name ? { label: name } : {}) });
      touched.add(x.entry.ref);
    };
    for (const x of after) {
      const prev = before.get(x.entry.ref);
      if (!prev) {
        // Mounted during the step: a section it opened on its way, or the component it reached behind one.
        if (x.spec.reveals && x.spec.state) {
          const closed = { value: Array.isArray(x.spec.state.value) ? [] : x.spec.state.value, open: false };
          for (const [key, value] of Object.entries(stateOf(x))) if (!same(closed[key as keyof typeof closed], value)) change(x, key, value);
        } else if (x.spec.overlay && x.spec.state?.open === true) change(x, "open", true);
        else if (x.entry === v.entry) {
          if (want) change(x, want[0], stateOf(x)[want[0]]);
          else if (x.row) change(x, "row", x.row);
        }
        continue;
      }
      for (const [key, value] of Object.entries(stateOf(x))) if (!same(prev[key], value)) change(x, key, value);
      // A row's own text changed (a member's role): report it on the row's component.
      const rowBefore = rowsBefore.get(x.entry.ref);
      if (rowBefore !== undefined && x.row !== undefined && rowBefore !== x.row) change(x, "row", x.row);
    }
    const nowRefs = new Set([...bridge.entries.values()].map((e) => e.ref));
    const gone = [...beforeRefs].filter((r) => !nowRefs.has(r.split(" ")[0]));
    const record: StepResult = { step: i, ref: v.entry.ref };
    if (action === "press") record.result = `Pressed ${typeof args[0] === "string" ? quote(v.items?.find((it) => it.value === args[0])?.label ?? args[0]) : quote(v.label ?? v.spec.kind)}.`;
    else if (typeof result === "string" || typeof result === "number") record.result = v.secret ? REDACTED : result;
    if (changes.length) record.changes = changes;
    if (gone.length) record.gone = gone.length > 10 ? [...gone.slice(0, 10), `and ${gone.length - 10} more`] : gone;
    steps.push(record);
  }
  return finish();
}
