import { Toolbar as RToolbar } from "radix-ui";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Groove } from "../foundations/Groove";
import { DISABLED_ATTR } from "../../lib/disabled";
import { Kbd } from "../foundations/Kbd";
import { Tray } from "../foundations/Tray";
import { Key } from "./Key";
import { ToolbarContext, useToolbar } from "./toolbarContext";
import { isDemo } from "../../lib/demo";

export interface ToolbarProps { children?: React.ReactNode; size?: "sm" | "md"; className?: string; "aria-label"?: string; ref?: React.Ref<HTMLDivElement> }

/** Toolbar on a raised pill tray; arrow keys move between its keys. Its keys default to round ghost keys (HorizonUI 1.1):
 * only a toggled-on key is raised, so the tray spends its depth once. The default is the tactile demo toolbar.
 *
 * @example
 * ```tsx
 * <Toolbar aria-label="Canvas tools" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/toolbar.md}
 */
export function Toolbar(props: ToolbarProps) {
  const demo = isDemo(props);
  const { children, size = "md", className, "aria-label": ariaLabel = "Tools", ref } = props;
  return (
    <ToolbarContext value={{ inToolbar: true, size, shape: "round", look: "ghost" }}>
      <RToolbar.Root asChild aria-label={ariaLabel}>
        <Tray ref={ref} padding={size === "sm" ? "sm" : "md"} radius="full" className={cn("w-fit gap-1", className)}>
          {children ?? (demo ? (
            <>
              <Key label="Select" icon={<Icons.Pointer />} />
              <Key label="Text" icon={<Icons.Type />} />
              <Key label="Note" icon={<Icons.StickyNote />} defaultPressed live />
              <Key label="Image" icon={<Icons.Image />} />
              <Key label="Link" icon={<Icons.Link />} />
              <Key label="Draw" icon={<Icons.PenLine />} />
              <ToolbarSeparator />
              <Key label="Grid" icon={<Icons.Grid />} />
              <Key label="Layout" icon={<Icons.Layout />} />
              <ToolbarSeparator />
              <ToolbarSearch />
              <ToolbarSeparator />
              <Key label="Zoom out" icon={<Icons.ZoomOut />} />
              <Key label="Fit" icon={<Icons.Scan />} />
              <Key label="Zoom in" icon={<Icons.ZoomIn />} />
            </>
          ) : null)}
        </Tray>
      </RToolbar.Root>
    </ToolbarContext>
  );
}

/** One-line divider between key groups, 4px clear on each side beyond the toolbar gap.
 *
 * @example
 * ```tsx
 * const caption = "text-hz-xs text-hz-fg-muted";
 *
 * <>
 *   <Toolbar aria-label="Edit tools">
 *     <Key label="Undo" icon={<Icons.Undo />} />
 *     <Key label="Redo" icon={<Icons.Redo />} />
 *     <ToolbarSeparator />
 *     <Key label="Cut" icon={<Icons.Cut />} />
 *     <Key label="Copy" icon={<Icons.Copy />} />
 *     <Key label="Paste" icon={<Icons.Clipboard />} />
 *     <ToolbarSeparator />
 *     <Key label="Delete" icon={<Icons.Trash />} tone="danger" />
 *   </Toolbar>
 *   <span className={caption}>Engraved separators split history, clipboard and destructive groups.</span>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/toolbar-separator.md}
 */
export function ToolbarSeparator({ className, ref }: { className?: string; ref?: React.Ref<HTMLSpanElement> }) {
  return <Groove ref={ref} orientation="vertical" className={cn("mx-1", className)} />;
}

export interface ToolbarSearchProps { placeholder?: string; shortcut?: string[]; width?: number; onOpen?: () => void; disabled?: boolean; className?: string; ref?: React.Ref<HTMLButtonElement> }

/** Search well pill with a shortcut keycap; clicking opens search (command palette).
 *
 * @example
 * ```tsx
 * <>
 *   <ToolbarSearch />
 *   <ToolbarSearch width={280} placeholder="Search files and symbols" shortcut={["⌘", "P"]} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/toolbar-search.md}
 */
export function ToolbarSearch(props: ToolbarSearchProps) {
  const demo = isDemo(props, ["width"]);
  const { placeholder = "Search", shortcut = demo ? ["⌘", "K"] : [], width = 230, onOpen, disabled, className, ref } = props;
  const { inToolbar, size } = useToolbar();
  const button = (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      onClick={onOpen}
      style={{ width }}
      className={cn("hz-well inline-flex shrink-0 items-center gap-2.5 rounded-full pl-3.5 pr-1.5 text-hz-md text-hz-fg-subtle hz-focus-ring", size === "sm" ? "h-hz-key-sm" : "h-hz-key", DISABLED_ATTR, className)}
    >
      <Icons.Search aria-hidden="true" className="size-4 shrink-0" />
      <span className="flex-1 text-left">{placeholder}</span>
      <Kbd keys={shortcut} />
    </button>
  );
  return inToolbar ? <RToolbar.Button asChild disabled={disabled}>{button}</RToolbar.Button> : button;
}
