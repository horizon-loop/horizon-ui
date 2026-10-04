import { useCallback, useEffect, useRef, useState } from "react";

interface StreamState { text: string; enabled: boolean; run: number; count: number }

export function useStream(opts: {
  text: string;
  enabled?: boolean;
  charsPerTick?: number;
  tickMs?: number;
  onDone?: () => void;
}): { shown: string; done: boolean; restart: () => void } {
  const { text, enabled = true, charsPerTick = 2, tickMs = 16, onDone } = opts;
  const [run, setRun] = useState(0);
  const [state, setState] = useState<StreamState>({ text, enabled, run: 0, count: enabled ? 0 : text.length });
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // The progress belongs to one (text, enabled, run). When any of them changes the count restarts in the same render,
  // so there is never a frame that shows the old count against the new text (a false "done" or a flash of full text).
  const current = state.text === text && state.enabled === enabled && state.run === run;
  const count = current ? state.count : enabled ? 0 : text.length;

  useEffect(() => {
    const at = (n: number): StreamState => ({ text, enabled, run, count: n });
    if (!enabled) { setState(at(text.length)); return; }
    setState(at(0));
    let n = 0;
    const id = setInterval(() => {
      n = Math.min(text.length, n + charsPerTick);
      setState(at(n));
      if (n >= text.length) { clearInterval(id); onDoneRef.current?.(); }
    }, tickMs);
    return () => clearInterval(id);
  }, [text, enabled, charsPerTick, tickMs, run]);

  const restart = useCallback(() => setRun((r) => r + 1), []);
  return { shown: text.slice(0, count), done: count >= text.length, restart };
}
