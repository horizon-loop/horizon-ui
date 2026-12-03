import { useRef, useState } from "react";
import type { DragEvent, KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons";
import { DISABLED } from "../../lib/disabled";
import { isDemo } from "../../lib/demo";

export interface FileDropProps {
  accept?: string;
  multiple?: boolean;
  onFiles?: (files: File[]) => void;
  title?: string;
  hint?: string;
  /** Lifecycle of the drop zone. */
  status?: "idle" | "dragging" | "uploading" | "done" | "error";
  disabled?: boolean;
  /** 0-100, shown while uploading. */
  progress?: number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const LOOK = {
  idle: "border-hz-line-strong bg-transparent hover:border-hz-fg-subtle",
  dragging: "border-hz-accent bg-hz-accent-tint hz-animate-pop-in",
  uploading: "border-hz-line-strong bg-hz-inset",
  done: "border-hz-success bg-hz-success-tint",
  error: "border-hz-danger bg-hz-danger-tint",
} as const;
const ICON_LOOK = {
  idle: "text-hz-fg-subtle",
  dragging: "text-hz-accent",
  uploading: "text-hz-fg-subtle",
  done: "text-hz-success-fg",
  error: "text-hz-danger-fg",
} as const;

/** Dashed drop zone: drag files in, or click / press Enter or Space to browse.
 *
 * @example
 * ```tsx
 * <FileDrop title="Drop files to add context" hint="or click to browse · up to 20 MB" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/file-drop.md}
 */
export function FileDrop(props: FileDropProps) {
  const demo = isDemo(props, ["accept", "multiple", "status", "progress"]);
  const {
    accept, multiple, onFiles, title = demo ? "Drop files to add context" : undefined, hint = demo ? "or click to browse · up to 20 MB" : undefined, status = "idle", disabled, progress = 0, className, ref,
  } = props;
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const shown = over && status === "idle" && !disabled ? "dragging" : status;
  const Icon = shown === "done" ? Icons.Success : shown === "error" ? Icons.Error : Icons.Upload;
  const emit = (list: FileList | null | undefined) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles?.(multiple ? files : files.slice(0, 1));
  };
  const uploading = status === "uploading";
  const locked = uploading || !!disabled;
  const open = () => { if (!locked) input.current?.click(); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!locked) emit(e.dataTransfer?.files);
  };
  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      <div
        role="button"
        tabIndex={0}
        data-state={shown}
        aria-disabled={locked || undefined}
        onClick={open}
        onKeyDown={onKeyDown}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center gap-1 overflow-hidden rounded-hz-card border border-dashed px-4 py-6 text-center hz-focus-ring hz-transition",
          disabled ? DISABLED : uploading ? "cursor-default" : "cursor-pointer",
          LOOK[shown],
        )}
      >
        <Icon aria-hidden="true" className={cn("size-5", ICON_LOOK[shown])} />
        <span className="text-hz-md font-medium text-hz-fg">{title}</span>
        <span className="text-hz-sm text-hz-fg-subtle">{hint}</span>
      </div>
      {shown === "uploading" && (
        <span
          role="progressbar"
          aria-label="Upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden rounded-b-hz-card bg-hz-line-soft"
        >
          <span className="block h-full bg-hz-accent-fill transition-[width] duration-[160ms]" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </span>
      )}
      <span role="status" className="sr-only">{status === "done" ? "Upload complete" : status === "error" ? "Upload failed" : ""}</span>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => { emit(e.target.files); e.target.value = ""; }}
      />
    </div>
  );
}
