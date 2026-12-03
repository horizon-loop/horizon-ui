import { useEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { Card } from "../data/Card";
import { Collapsible } from "../overlays/Collapsible";
import { Button } from "../actions/Button";
import * as Icons from "../../icons/index";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { isDemo } from "../../lib/demo";

export interface ErrorCardProps {
  title?: ReactNode;
  message?: ReactNode;
  stack?: string;
  onRetry?: () => void;
  onReport?: () => void;
  /** Stack trace expanded (controlled / uncontrolled). */
  open?: boolean;
  /** Start with the stack trace expanded. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_STACK = [
  "InvoiceService.kt:42 — cannot find RateTable",
  "    at com.example.billing.InvoiceService.price(InvoiceService.kt:42)",
  "    at com.example.billing.InvoiceService.total(InvoiceService.kt:31)",
  "    at com.example.billing.CheckoutController.submit(CheckoutController.kt:88)",
  "    at com.example.http.Router.dispatch(Router.kt:57)",
  "    at com.example.http.Server.handle(Server.kt:120)",
].join("\n");

/** A failure summary with an expandable stack trace, Retry and Copy.
 *
 * @example
 * ```tsx
 * <ErrorCard />
 * ```
 * @see {@link https://horizonui.dev/docs/components/error-card.md}
 */
export function ErrorCard(props: ErrorCardProps) {
  const demo = isDemo(props);
  const {
    title = demo ? "Build failed" : undefined, message = demo ? "Cannot find RateTable" : undefined, stack = demo ? DEFAULT_STACK : undefined, onRetry, onReport, open: openProp, defaultOpen = false, onOpenChange, className, ref,
  } = props;
  const [open, setOpen] = useControllable<boolean>({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = () => {
    const text = stack || (typeof message === "string" ? message : "");
    const write = navigator.clipboard?.writeText(text);
    if (!write) return; // no clipboard (insecure context, old webview): leave the button as is
    write.then(
      () => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };
  return (
    <Card
      ref={ref}
      className={cn("w-full", className)}
      title={<span className="flex items-center gap-2 text-hz-danger-fg"><Icons.Error className="size-4 shrink-0" />{title}</span>}
      description={null}
      footer={
        <div className="flex items-center gap-2">
          <Button size="sm" leading={<Icons.Refresh />} onClick={onRetry}>Retry</Button>
          <Button size="sm" variant="ghost" leading={copied ? <Icons.Check /> : <Icons.Copy />} onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
          {onReport && <Button size="sm" variant="ghost" onClick={onReport}>Report</Button>}
        </div>
      }
    >
      <div className="text-hz-md text-hz-fg-muted">{message}</div>
      {stack && (
        <Collapsible variant="link" title="Stack trace" open={open} onOpenChange={setOpen} className="gap-2">
          <pre className="overflow-auto rounded-hz-field bg-hz-inset p-3 font-hz-mono text-hz-xs text-hz-fg-muted">{stack}</pre>
        </Collapsible>
      )}
    </Card>
  );
}
