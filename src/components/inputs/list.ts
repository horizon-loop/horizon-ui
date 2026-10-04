import { DISABLED_DATA } from "../../lib/disabled";

/* Shared look of every list and menu: a raised tray holding 36px rows whose highlight sinks like a pressed keycap
 * (spec 97, sketch v5.css .menu / .it; ruling R40). Literal strings only. Menus added later (SplitButton, context
 * menus, command palette) use these too. */
export const TRAY = "hz-tray rounded-hz-tray p-2";
const ROW_BASE = `relative flex cursor-default select-none items-center rounded-hz-key outline-none hz-transition ${DISABLED_DATA}`;
const ROW = `${ROW_BASE} h-hz-list-row gap-2 px-2.5 text-hz-md`;
const SINK = "data-[highlighted]:bg-hz-key-down data-[highlighted]:shadow-hz-key-down data-[active]:bg-hz-key-down data-[active]:shadow-hz-key-down";
export const OPTION = `${ROW} text-hz-fg ${SINK}`;
/** Command palette result row: taller (40px) and roomier than a menu row, same sinking highlight (sketch v5.css .t-row). */
export const PALETTE_OPTION = `${ROW_BASE} h-hz-palette-row gap-3 px-3 text-[14.5px] text-hz-fg ${SINK}`;
/** Menu rows: no per-row highlight, because menus draw one gliding sunken highlight (useGlide) behind the rows. */
export const MENU_ROW = `${ROW} text-hz-fg`;
/** Destructive menu row: danger text and icon colour, never a fill. */
export const MENU_ROW_DANGER = `${ROW} text-hz-danger-fg`;
export const GROUP_LABEL = "hz-caps text-hz-xs text-hz-fg-subtle px-2.5 pt-2 pb-1";
