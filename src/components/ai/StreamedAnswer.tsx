import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useStream } from "../../lib/useStream";
import { Button } from "../actions/Button";
import { Caret } from "./Caret";
import { DEMO_ANSWER, DEMO_ANSWER_SOURCES, DEMO_FOLLOW_UPS } from "./fixtures";
import { Markdown } from "./Markdown";
import { useMotionReduced } from "../../lib/useMotionReduced";
import { SourceChip } from "./SourceChip";
import { isDemo } from "../../lib/demo";

export interface AnswerSource { id: string; title: string; url?: string }
export interface StreamedAnswerProps {
  content?: string;
  /** The host is still receiving text: render `content` as-is with a caret and `aria-busy`. */
  streaming?: boolean;
  /** The component reveals `content` itself. Default true only when rendered with zero props. Instant under reduced motion. */
  simulate?: boolean;
  /** Characters per 16ms tick when simulating. Default 3. */
  speed?: number;
  /** Numbered citation chips after the text. */
  sources?: AnswerSource[];
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  onDone?: () => void;
  /** Render the text as Markdown. Default true. */
  markdown?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** An assistant answer that streams in: Markdown of the revealed text, a caret, then citations and follow-up chips once done. */
export function StreamedAnswer(props: StreamedAnswerProps) {
  const demo = isDemo(props, ["speed", "markdown"]);
  const {
    content, streaming, simulate, speed = 3, sources, followUps, onFollowUp, onDone, markdown = true, className, ref,
  } = props;
  const text = content ?? (demo ? DEMO_ANSWER : "");
  const sourceList = sources ?? (demo ? DEMO_ANSWER_SOURCES : []);
  const followUpList = followUps ?? (demo ? DEMO_FOLLOW_UPS : []);
  const sim = simulate ?? demo;
  const reduced = useMotionReduced();
  const animate = sim && !reduced;
  const stream = useStream({ text, enabled: animate, charsPerTick: speed });
  const shown = animate ? stream.shown : text;
  const live = !!streaming || (animate && !stream.done);

  // onDone fires once per completed content: the key is the text it fired for, cleared whenever streaming resumes.
  const wasLive = useRef(false);
  const doneFor = useRef<string | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (live) { doneFor.current = null; wasLive.current = true; setAnnouncement(""); return; }
    if ((wasLive.current || sim) && doneFor.current !== text) {
      doneFor.current = text;
      onDoneRef.current?.();
      if (wasLive.current) setAnnouncement("Response complete");
    }
    wasLive.current = false;
  }, [live, sim, text]);

  const caret = live ? <Caret idle={shown === ""} /> : null;
  return (
    <div ref={ref} aria-busy={live} className={cn("flex min-w-0 flex-col gap-3", className)}>
      {markdown ? (
        <Markdown source={shown} streaming={live} trailing={caret} />
      ) : (
        <p className="whitespace-pre-wrap text-hz-md text-hz-fg">
          {live ? <span className="hz-stream-tail">{shown}</span> : shown}
          {caret}
        </p>
      )}
      <span role="status" className="sr-only">{announcement}</span>
      {!live && sourceList.length > 0 && (
        <ul aria-label="Sources" className="hz-animate-fade-in flex flex-wrap gap-1.5">
          {sourceList.map((s) => {
            const chip = "inline-flex h-6 max-w-56 items-center gap-1.5 rounded-full bg-hz-hover-2 px-2 text-hz-sm text-hz-fg";
            const body = (
              <>
                <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-hz-inset text-hz-xs font-medium text-hz-fg-muted hz-tabular">{s.id}</span>
                <span className="truncate">{s.title}</span>
              </>
            );
            return (
              <li key={s.id}><SourceChip url={s.url} className={chip}>{body}</SourceChip></li>
            );
          })}
        </ul>
      )}
      {!live && followUpList.length > 0 && (
        <div className="hz-animate-fade-in flex flex-wrap gap-1.5">
          {followUpList.map((q) => <Button key={q} size="sm" onClick={() => onFollowUp?.(q)}>{q}</Button>)}
        </div>
      )}
    </div>
  );
}
