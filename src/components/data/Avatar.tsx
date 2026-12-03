import { useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { FILL_TEXT } from "../../lib/tone";
import { CAT_BG, CAT_COLORS, CAT_TEXT, initials } from "./cat";
import { isDemo } from "../../lib/demo";

type AvatarSize = 16 | 20 | 24 | 32 | 40;

export interface AvatarProps {
  name?: string;
  src?: string;
  size?: AvatarSize;
  status?: "online" | "busy" | "away" | "offline";
  /** Agent avatar: Bot glyph on the AI gradient. */
  bot?: boolean;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

export const AVATAR_SIZE: Record<AvatarSize, string> = {
  16: "size-4 text-[7px]",
  20: "size-5 text-[8px]",
  24: "size-6 text-[10px]",
  32: "size-8 text-hz-xs",
  40: "size-10 text-hz-sm",
};
const GLYPH: Record<AvatarSize, number> = { 16: 9, 20: 11, 24: 13, 32: 17, 40: 21 };
const DOT: Record<AvatarSize, string> = { 16: "size-1.5", 20: "size-2", 24: "size-2", 32: "size-2.5", 40: "size-2.5" };
const STATUS = { online: "bg-hz-success", busy: "bg-hz-danger", away: "bg-hz-warning", offline: "bg-hz-fg-subtle" } as const;

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}
/** Person or agent avatar. Initials sit on a colour picked deterministically from the name.
 *
 * @example
 * ```tsx
 * <>
 *   <Avatar size={16} name="Ada Lovelace" status="online" />
 *   <Avatar size={20} name="Grace Hopper" status="online" />
 *   <Avatar size={24} name="Alan Turing" status="online" />
 *   <Avatar size={32} name="Edsger Dijkstra" status="online" />
 *   <Avatar size={40} name="Barbara Liskov" status="online" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/avatar.md}
 */
export function Avatar(props: AvatarProps) {
  const demo = isDemo(props);
  const { name = demo ? "Ada Lovelace" : "", src, size = 24, status, bot, className, ref } = props;
  const [failedSrc, setFailedSrc] = useState<string | undefined>();
  const image = src && failedSrc !== src ? src : undefined; // a broken image falls back to initials
  const cat = CAT_COLORS[hash(name) % CAT_COLORS.length];
  const fill = bot ? `bg-hz-ai ${FILL_TEXT.ai}` : cn(CAT_BG[cat], CAT_TEXT[cat]);
  return (
    <span ref={ref} role="img" aria-label={name || undefined} className={cn("relative inline-flex shrink-0", AVATAR_SIZE[size], className)}>
      <span className={cn("flex size-full select-none items-center justify-center overflow-hidden rounded-full font-semibold leading-none", !image && fill)}>
        {image ? (
          <img src={image} alt="" className="size-full object-cover" onError={() => setFailedSrc(image)} />
        ) : bot ? (
          <Icons.Bot size={GLYPH[size]} />
        ) : (
          initials(name)
        )}
      </span>
      {status && <span aria-hidden="true" data-status={status} className={cn("absolute bottom-0 right-0 rounded-full ring-2 ring-hz-surface", DOT[size], STATUS[status])} />}
    </span>
  );
}

const DEFAULT_PEOPLE: { name: string; src?: string }[] = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }, { name: "Edsger Dijkstra" }, { name: "Barbara Liskov" }];

/** Overlapping avatars with a "+N" overflow chip.
 *
 * @example
 * ```tsx
 * const PEOPLE = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }, { name: "Edsger Dijkstra" }, { name: "Barbara Liskov" }, { name: "Donald Knuth" }];
 *
 * <AvatarStack people={PEOPLE.slice(0, 3)} size={32} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/avatar-stack.md}
 */
export function AvatarStack(props: {
  people?: { name: string; src?: string }[];
  max?: number;
  size?: AvatarSize;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}) {
  const demo = isDemo(props, ["max"]);
  const { people = demo ? DEFAULT_PEOPLE : [], max = 3, size = 24, className, ref } = props;
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span ref={ref} className={cn("inline-flex items-center", className)}>
      {shown.map((p, i) => (
        <Avatar key={`${p.name}-${i}`} name={p.name} src={p.src} size={size} className={cn("rounded-full ring-2 ring-hz-surface", i > 0 && "-ml-1.5")} />
      ))}
      {extra > 0 && (
        <span role="img" aria-label={`${extra} more`} className={cn("-ml-1.5 inline-flex shrink-0 items-center justify-center rounded-full bg-hz-hover-2 font-semibold leading-none text-hz-fg-muted ring-2 ring-hz-surface hz-tabular", AVATAR_SIZE[size])}>
          +{extra}
        </span>
      )}
    </span>
  );
}
