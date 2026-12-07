/* @horizonloop/ui/behaviors: the hooks HorizonUI's own components are built from, for components an app or an agent builds.
 * A component made with them moves like the shipped ones (one tab stop, arrow keys, Escape that a field can keep) and,
 * through useAgentNode, joins the agent bridge of the nearest `HorizonProvider agent`. dist/behaviors.js shares its code
 * with the package's client entry, so both see the same provider. `useControllable` stays in the root export. */
export { useRoving } from "./lib/useRoving";
export type { RovingOptions } from "./lib/useRoving";
export { useListNav } from "./lib/useListNav";
export type { ListNavOptions } from "./lib/useListNav";
export { useGlide } from "./lib/useGlide";
export type { GlideOptions } from "./lib/useGlide";
export { ownsEscape, OWNS_ESCAPE_ATTR } from "./lib/ownsEscape";
export { revealIn } from "./lib/reveal";
export { useAgentNode } from "./lib/useAgentNode";
export type { AgentItem, AgentNodeSpec } from "./lib/agentKey";
