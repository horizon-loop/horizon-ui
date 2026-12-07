import { useRef } from "react";
import type { CSSProperties, ReactElement, ReactNode, Ref } from "react";
import { Dialog as RDialog } from "radix-ui";
import { cn } from "../../lib/cn";
import { LAYER, ignoreToaster } from "../../lib/layers";
import { ownsEscape } from "../../lib/ownsEscape";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { IconButton } from "../actions/IconButton";
import { FormField } from "../inputs/FormField";
import { TextField } from "../inputs/TextField";
import { Portal } from "../foundations/Portal";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { pressButton, useAgentNode } from "../../lib/useAgentNode";

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who did it (`details.source`); `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  /** Element that opens the dialog; default is an "Open dialog" button. Pass `null` for none (controlled use). */
  trigger?: ReactElement | null;
  /** Without a title the dialog gets a visually hidden "Dialog" label so it stays named. */
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Width: 400 / 520 / 680 / 880 px. Default "md". */
  size?: "sm" | "md" | "lg" | "xl";
  /** Close button, Escape and outside click close the dialog. Default true. */
  dismissible?: boolean;
  /** Merged onto the content element. */
  className?: string;
  /** The content element (the `role="dialog"` panel). */
  ref?: Ref<HTMLDivElement>;
  /** Portal target. Defaults to the document body; a transformed element keeps the dialog inside it (docs, mocks). */
  container?: HTMLElement | null;
  /** Default true: traps focus, locks page scroll and hides the rest of the page from assistive tech. `false` leaves the
   * page usable, for a dialog shown inside a mock through `container`: clicks outside that container then never close it. */
  modal?: boolean;
}

const FIELD_SELECTOR = "input, textarea, select, [contenteditable=true], [role=combobox], [role=checkbox], [role=switch], [role=radio]";
const SKIP_SELECTOR = '[aria-hidden="true"], [tabindex="-1"], :disabled, [type=hidden]';

const WIDTH: Record<NonNullable<DialogProps["size"]>, number> = { sm: 400, md: 520, lg: 680, xl: 880 };

export const SCRIM = `fixed inset-0 ${LAYER.overlay} bg-hz-scrim backdrop-blur-[2px] hz-animate-fade-in data-[state=closed]:hz-animate-fade-out`;

/** Shared body of Dialog and Sheet: scrim, header, scrolling body, footer bar, close button. */
export interface DialogShellProps extends Omit<DialogProps, "size"> {
  /** Classes for the content element (position, surface, radius). */
  contentClass: string;
  contentStyle?: CSSProperties;
  footerClass?: string;
  side?: string;
}

export function DialogShell({
  open, defaultOpen, onOpenChange, trigger, title, description, children, footer, dismissible = true,
  className, ref, container, modal = true, contentClass, contentStyle, footerClass, side,
}: DialogShellProps) {
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  const innerRef = useRef<HTMLDivElement | null>(null);
  useAgentNode(() => ({
    kind: side ? "Sheet" : "Dialog", element: innerRef, state: { open: isOpen }, overlay: true,
    actions: { close: () => setOpen(false, "agent"), press: (text: string) => pressButton(innerRef.current, text) },
  }));
  const setRef = (node: HTMLDivElement | null) => {
    innerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };
  // Initial focus: the first real field, otherwise the panel itself (never the close button). Radix renders hidden bubble
  // inputs and selects next to checkboxes and selects; those, and disabled or untabbable candidates, are skipped.
  const focusFirst = (e: Event) => {
    e.preventDefault();
    const panel = innerRef.current;
    const candidates = panel?.querySelectorAll<HTMLElement>(FIELD_SELECTOR) ?? [];
    for (const el of candidates) {
      if (el.matches(SKIP_SELECTOR)) continue;
      el.focus({ preventScroll: true });
      if (document.activeElement === el) return;
    }
    panel?.focus({ preventScroll: true });
  };
  // A non-modal dialog open on its first render (docs, mocks, a page load) keeps focus where it is, like Popover
  // (decision 10): moving it in would jump the page. A modal dialog always takes focus; one the user opens focuses as above.
  const startedOpen = useRef(isOpen && !modal);
  const onOpenAutoFocus = (e: Event) => {
    if (!startedOpen.current) return focusFirst(e);
    startedOpen.current = false;
    e.preventDefault();
  };
  const hasTitle = title !== undefined && title !== null && title !== false;
  const onEscape = (e: KeyboardEvent) => { if (!dismissible || ownsEscape(e)) e.preventDefault(); };
  const onOutside = (e: { target: EventTarget | null; preventDefault: () => void }) => {
    ignoreToaster(e);
    const beyondMock = !modal && container != null && e.target instanceof Node && !container.contains(e.target);
    if (!dismissible || beyondMock) e.preventDefault();
  };
  return (
    <RDialog.Root open={isOpen} onOpenChange={(o) => setOpen(o)} modal={modal}>
      {trigger !== null && <RDialog.Trigger asChild>{trigger ?? <Button>Open dialog</Button>}</RDialog.Trigger>}
      <Portal container={container}>
        {/* Radix renders no Overlay for a non-modal dialog; the scrim is still part of the look. */}
        {modal ? <RDialog.Overlay data-hz-scrim="" className={SCRIM} /> : isOpen && <div data-hz-scrim="" aria-hidden="true" className={SCRIM} />}
        <RDialog.Content
          ref={setRef}
          onOpenAutoFocus={onOpenAutoFocus}
          data-side={side}
          {...(description ? {} : { "aria-describedby": undefined })}
          onEscapeKeyDown={onEscape}
          onPointerDownOutside={onOutside}
          onInteractOutside={onOutside}
          style={contentStyle}
          className={cn(LAYER.overlay, "flex flex-col overflow-hidden bg-hz-dialog text-hz-fg shadow-hz-4", contentClass, className)}
        >
          <div className="flex items-start gap-3 p-5 pb-3">
            <div className="min-w-0 flex-1">
              {hasTitle ? (
                <RDialog.Title className="text-hz-lg font-semibold text-hz-fg">{title}</RDialog.Title>
              ) : (
                <RDialog.Title className="sr-only">Dialog</RDialog.Title>
              )}
              {description ? (
                <RDialog.Description className="mt-1 text-hz-md text-hz-fg-muted">{description}</RDialog.Description>
              ) : null}
            </div>
            {dismissible && (
              <RDialog.Close asChild>
                <IconButton tooltip={false} variant="ghost" size="sm" icon={<Icons.Close />} label="Close" />
              </RDialog.Close>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-5 pb-5 text-hz-md">{children}</div>
          {footer && <div className={cn("flex justify-end gap-2 bg-hz-panel p-4 hz-hairline-t", footerClass)}>{footer}</div>}
        </RDialog.Content>
      </Portal>
    </RDialog.Root>
  );
}

/** Modal dialog with a scrim, header, body and footer bar. Content renders through Portal; `ref` is the dialog panel.
 *
 * @example
 * ```tsx
 * const behind = <span className="text-hz-sm text-hz-fg-muted">Workspace content behind the dialog</span>;
 *
 * <>
 *   {behind}
 *   <Dialog defaultOpen trigger={null} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/dialog.md}
 */
export function Dialog(props: DialogProps) {
  const demo = isDemo(props, ["dismissible", "container", "modal", "trigger"]);
  const {
    size = "md",
    title = demo ? "Rename file" : undefined,
    description = demo ? "Update references in 4 files." : undefined,
    children = demo ? (
      <FormField label="New name">
        <TextField defaultValue="invoice-service.ts" />
      </FormField>
    ) : undefined,
    footer = demo ? (
      <>
        <RDialog.Close asChild><Button variant="ghost">Cancel</Button></RDialog.Close>
        <RDialog.Close asChild><Button variant="primary">Rename</Button></RDialog.Close>
      </>
    ) : undefined,
    ...rest
  } = props;
  return (
    <DialogShell
      {...rest}
      title={title}
      description={description}
      footer={footer}
      contentClass="hz-overlay-motion fixed inset-0 m-auto h-fit max-h-[85vh] max-w-[calc(100vw-2rem)] rounded-hz-window"
      contentStyle={{ width: WIDTH[size] }}
      footerClass="rounded-b-hz-window"
    >
      {children}
    </DialogShell>
  );
}
