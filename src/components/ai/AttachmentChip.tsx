import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { FileIcon, fileKindFromName } from "../../icons/fileTypes";
import type { Attachment } from "./ChatMessage";
import { formatTokens } from "./format";

/** One attachment: file icon, name, token count (or size). Internal; with `onRemove` it ends in a remove button. */
export function AttachmentChip({ attachment: a, onRemove, disabled }: { attachment: Attachment; onRemove?: () => void; disabled?: boolean }) {
  return (
    <li className={cn("hz-animate-pop-in inline-flex h-6 max-w-56 items-center gap-1.5 rounded-hz-key bg-hz-surface text-hz-sm text-hz-fg shadow-hz-btn", onRemove ? "pl-2 pr-1" : "px-2")}>
      <FileIcon kind={a.kind ?? fileKindFromName(a.name)} />
      <span className="truncate">{a.name}</span>
      {a.tokens != null ? <span className="shrink-0 text-hz-fg-subtle hz-tabular">{formatTokens(a.tokens)}</span>
        : a.size ? <span className="shrink-0 text-hz-fg-subtle hz-tabular">{a.size}</span> : null}
      {onRemove && (
        <button
          type="button"
          data-remove-id={a.id}
          aria-label={`Remove ${a.name}`}
          disabled={disabled}
          onClick={onRemove}
          className="flex size-4 shrink-0 items-center justify-center rounded-full text-hz-fg-subtle hz-transition hover:text-hz-fg hz-focus-ring"
        >
          <Icons.Close aria-hidden="true" className="size-3" />
        </button>
      )}
    </li>
  );
}
