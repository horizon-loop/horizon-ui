import { createContext, useContext } from "react";

export interface ToolbarContextValue { inToolbar: boolean; size: "sm" | "md"; shape: "square" | "round"; look: "raised" | "ghost" }

/** Lets Key and ToolbarSearch join the toolbar's roving focus and inherit its size; a Toolbar also makes its keys round ghosts. Internal. */
export const ToolbarContext = createContext<ToolbarContextValue>({ inToolbar: false, size: "md", shape: "square", look: "raised" });
export const useToolbar = () => useContext(ToolbarContext);
