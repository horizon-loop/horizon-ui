import { Dialog as RDialog } from "radix-ui";
import { Button } from "../actions/Button";
import { FormField } from "../inputs/FormField";
import { TextField } from "../inputs/TextField";
import { DialogShell, type DialogProps } from "./Dialog";
import { isDemo } from "../../lib/demo";

export interface SheetProps extends Omit<DialogProps, "size"> {
  /** Edge the panel slides in from. Default "right". */
  side?: "right" | "left" | "bottom";
  /** Panel width in px for left/right sheets. Default 420. */
  width?: number;
}

const SIDE_CLASS: Record<NonNullable<SheetProps["side"]>, string> = {
  right: "fixed inset-y-0 right-0 h-full max-w-full rounded-l-hz-window hz-slide-right",
  left: "fixed inset-y-0 left-0 h-full max-w-full rounded-r-hz-window hz-slide-left",
  bottom: "fixed inset-x-0 bottom-0 w-full max-h-[85vh] rounded-t-hz-window hz-slide-bottom",
};

/** Modal panel that slides in from an edge. Content renders through Portal; `ref` is the panel.
 *
 * @example
 * ```tsx
 * const behind = <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the sheet</span>;
 *
 * <>
 *   {behind}
 *   <Sheet defaultOpen trigger={null} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/sheet.md}
 */
export function Sheet(props: SheetProps) {
  const demo = isDemo(props, ["width", "container", "dismissible", "trigger", "side", "modal"]);
  const {
    side = "right",
    width = 420,
    trigger = <Button>Open sheet</Button>,
    title = demo ? "Settings" : undefined,
    description = demo ? "Changes apply to this workspace." : undefined,
    children = demo ? (
      <div className="flex flex-col gap-4">
        <FormField label="Workspace name"><TextField defaultValue="kotlin-service" /></FormField>
        <FormField label="Default branch"><TextField defaultValue="main" /></FormField>
      </div>
    ) : undefined,
    footer = demo ? (
      <>
        <RDialog.Close asChild><Button variant="ghost">Cancel</Button></RDialog.Close>
        <RDialog.Close asChild><Button variant="primary">Save</Button></RDialog.Close>
      </>
    ) : undefined,
    ...rest
  } = props;
  return (
    <DialogShell
      {...rest}
      trigger={trigger}
      title={title}
      description={description}
      footer={footer}
      side={side}
      contentClass={SIDE_CLASS[side]}
      contentStyle={side === "bottom" ? undefined : { width }}
    >
      {children}
    </DialogShell>
  );
}
