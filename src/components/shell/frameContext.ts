import { createContext, useContext } from "react";

/** Set inside an AppFrame slot. The slot owns the floating-panel chrome (radius, shadow, background), so panels render flush and fill it,
 * and `hide` collapses the slot (DockPanel's default Hide button calls it). */
export interface FramePanel { hide: () => void }
export const FramePanelContext = createContext<FramePanel | null>(null);
export const useFramePanel = () => useContext(FramePanelContext);
