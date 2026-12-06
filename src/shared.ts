/* The exports that need no client: no hooks, state or browser APIs. The build puts every other export in dist/client.js
 * under "use client", and dist/index.js re-exports both, so React Server Components (Next.js App Router layouts and
 * pages) can render the components and still call these (`cn(...)`, `<Icons.Search />`) on the server. */
export { cn } from "./lib/cn";
export * as Icons from "./icons/index";
export { wrapIcon } from "./icons/Icon";
export { FileIcon, fileKindFromName } from "./icons/fileTypes";
export { fuzzyMatch } from "./lib/fuzzy";
export { highlight, SYNTAX_CLASS } from "./lib/highlight";
