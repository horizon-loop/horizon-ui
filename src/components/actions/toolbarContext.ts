import { createContext, useContext } from "react";

export interface ToolbarContextValue { inToolbar: boolean; size: "sm" | "md" }

/** Lets Key and ToolbarSearch join the toolbar's roving focus and inherit its size. Internal. */
export const ToolbarContext = createContext<ToolbarContextValue>({ inToolbar: false, size: "md" });
export const useToolbar = () => useContext(ToolbarContext);
