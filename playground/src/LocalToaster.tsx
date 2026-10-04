import { createContext, useContext } from "react";
import { Toaster } from "@horizonloop/ui";
import type { ToasterProps } from "@horizonloop/ui";

/** True when the page around the specimens already mounts a Toaster (the website does). Every live Toaster renders the
 * whole toast store, so a second one would show each toast twice. */
export const PageHasToaster = createContext(false);

/** A specimen's own live Toaster, skipped when the host page provides one. */
export function LocalToaster(props: ToasterProps) {
  return useContext(PageHasToaster) ? null : <Toaster {...props} />;
}
