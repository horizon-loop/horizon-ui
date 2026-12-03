import { Kbd } from "../foundations/Kbd";
import { Spinner } from "../actions/Spinner";
import * as Icons from "../../icons/index";
import { TextField } from "./TextField";
import type { TextFieldProps } from "./TextField";

export interface SearchFieldProps extends Omit<TextFieldProps, "leading"> {
  /** Keycaps shown while the field is empty. */
  shortcut?: string[];
  loading?: boolean;
}

/** Search input (`type="search"`): magnifier, clear button when non-empty, optional shortcut hint, spinner while loading.
 *
 * @example
 * ```tsx
 * <>
 *   <SearchField shortcut={["⌘", "K"]} placeholder="Search everywhere" aria-label="Search everywhere" />
 *   <SearchField defaultValue="rate table" aria-label="Search" />
 *   <SearchField loading defaultValue="RateTable" aria-label="Searching" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/search-field.md}
 */
export function SearchField({ shortcut, loading = false, placeholder = "Search", clearable = true, emptyTrailing, trailing, ...rest }: SearchFieldProps) {
  return (
    <TextField
      type="search"
      placeholder={placeholder}
      clearable={clearable}
      aria-busy={loading || undefined}
      leading={<Icons.Search aria-hidden="true" />}
      emptyTrailing={emptyTrailing ?? (shortcut && !loading ? <Kbd keys={shortcut} /> : undefined)}
      trailing={loading ? <Spinner size={14} className="shrink-0 text-hz-fg-subtle" /> : trailing}
      {...rest}
    />
  );
}
