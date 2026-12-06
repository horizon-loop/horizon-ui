import { DISABLED_DATA } from "../../lib/disabled";

/* Shared look of every list and menu: a raised tray holding 36px rows whose highlight is raised like a keycap
 * (spec 97, sketch v5.css .menu / .it; ruling R40). Literal strings only. Menus added later (SplitButton, context
 * menus, command palette) use these too. */
export const TRAY = "hz-tray rounded-hz-tray p-hz-tray-pad";
const ROW_BASE = `relative flex cursor-default select-none items-center rounded-hz-key outline-none hz-transition ${DISABLED_DATA}`;
const ROW = `${ROW_BASE} h-hz-list-row gap-2 px-2.5 text-hz-md`;
const RAISE = "data-[highlighted]:bg-hz-key data-[highlighted]:shadow-hz-key data-[active]:bg-hz-key data-[active]:shadow-hz-key";
export const OPTION = `${ROW} text-hz-fg ${RAISE}`;
/** Command palette result row: taller (40px) and roomier than a menu row, same raised highlight (sketch v5.css .t-row). */
export const PALETTE_OPTION = `${ROW_BASE} h-hz-palette-row gap-3 px-3 text-[14.5px] text-hz-fg ${RAISE}`;
/** Menu rows: no per-row highlight, because menus draw one gliding raised highlight (useGlide) behind the rows. */
export const MENU_ROW = `${ROW} text-hz-fg`;
/** Destructive menu row: danger text and icon colour, never a fill. */
export const MENU_ROW_DANGER = `${ROW} text-hz-danger-fg`;
export const GROUP_LABEL = "hz-caps text-hz-xs text-hz-fg-subtle px-2.5 pt-2 pb-1";
