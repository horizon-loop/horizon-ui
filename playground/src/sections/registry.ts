import type React from "react";
import { foundationsSections } from "./foundations";
import { actionsSections } from "./actions";
import { inputsSections } from "./inputs";
import { dataSections } from "./data";
import { feedbackSections } from "./feedback";
import { overlaysSections } from "./overlays";
import { navSections } from "./nav";
import { shellSections } from "./shell";
import { aiSections } from "./ai";
import { screensSections } from "./screens";

export interface SectionDef {
  id: string;
  group: string;
  title: string;
  render: () => React.ReactNode;
  /** Screenshot viewport in CSS px. Default 1280 wide and 900 tall (overlays-* sections use 1500 tall). */
  viewport?: { width: number; height: number };
  /** Render the section edge to edge at its viewport size, without the title or specimen grid (composed screens). */
  bare?: boolean;
  /** Extra wait in ms before the screenshot, for sections whose content settles on a timer (default 350). */
  settleMs?: number;
}

/** Every task appends its group file here. */
export const sections: SectionDef[] = [...foundationsSections, ...actionsSections, ...inputsSections, ...dataSections, ...feedbackSections, ...overlaysSections, ...navSections, ...shellSections, ...aiSections, ...screensSections];
