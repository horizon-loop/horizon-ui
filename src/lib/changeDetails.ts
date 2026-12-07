/** Who asked for a change: a person using the component, or an agent through `@horizonloop/ui/agent`. */
export type ChangeSource = "user" | "agent";

/** The second argument of every `on…Change` callback. `cancel()` keeps the current value: the component does not update,
 * and an agent's step that asked for the change fails with "didn't take". */
export interface ChangeDetails {
  readonly source: ChangeSource;
  cancel(): void;
  readonly cancelled: boolean;
}

export function changeDetails(source: ChangeSource = "user"): ChangeDetails {
  let cancelled = false;
  return {
    source,
    cancel() { cancelled = true; },
    get cancelled() { return cancelled; },
  };
}
