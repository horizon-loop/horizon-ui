# Materials, tokens, density, themes, motion

HorizonUI's look is soft depth: controls are physical. Things you press rise, things you type into sink, bars float.
The components already wear these materials. Use the utilities below only for your own markup, so it matches.
Source: `src/styles/tokens.css`, `tactile.css`, `motion.css`, `utilities.css`.

## The five materials

| Material | What it is | Used by | Utility |
|---|---|---|---|
| Key | A raised keycap: light gradient face, ring, small drop. Sinks 1px when pressed or on. | Button, IconButton, Key, Kbd, SegmentedControl thumb, ToolRun, Tree and list highlights | `hz-key`; a toolbar's ghost key is `hz-key-ghost` (no surface at rest, raised when on) |
| Well | A sunken inset. | Checkbox, Radio, Switch track, Slider track, SegmentedControl track | `hz-well`; text fields `hz-field` (adds hover and the focus glow) |
| Tray | A raised pill or panel that floats over content. | Tray, ActionBar, PromptComposer, PermissionPrompt, SelectionToolbar, menus | `hz-tray` (radius `rounded-hz-tray`) |
| Groove | One 1px separator line between groups. | Groove, SplitButton, menus, Sidebar | `bg-hz-groove` |
| Card | A flat surface with a shadow level. | Card (`elevation` 0 to 4, default 1) | `bg-hz-surface rounded-hz-card shadow-hz-1` (level 0 is `ring-1 ring-hz-line`) |

Filled keys use `bg-hz-ink-fill` (primary) and `bg-hz-accent-fill` (accent).

## Tokens

Every token is a Tailwind utility with the `hz` prefix. Tailwind's default palette is cleared (`--color-*: initial`),
so `bg-blue-500` renders nothing.

- Surfaces, back to front: `canvas`, `panel`, `surface`, `raised`, `overlay`, `dialog`; sunken: `inset`, `field`, `well`.
- Text: `fg`, `fg-muted`, `fg-subtle`, `fg-disabled`, `fg-on-accent`; `ink` and `on-ink` for filled controls.
- Lines: `line`, `line-strong`, `line-soft`. States: `hover`, `hover-2`, `pressed`, `selected`, `selected-inactive`, `focus-ring`.
- Accent: `accent`, `accent-hover`, `accent-solid`, `accent-tint`, `accent-fg`.
- Status: `success`, `warning`, `danger`, `info`, each with `-tint` and `-fg` (`danger` also `-solid`).
- Categories (charts, tags, swatches): `cat-1` to `cat-8`. Syntax: `syn-*`. Version control: `vcs-*`. Live: `live`.
- AI: `ai-1` to `ai-3`, `ai-text-1` to `ai-text-3`.
- Radius: `rounded-hz-chip` 6, `-control` 8, `-field` 8, `-key` 8, `-card` 12, `-tray` 16, `-window` 16 (px).
- Type: `text-hz-xs` 11, `-sm` 12, `-base` 13, `-md` 14, `-lg` 16, `-xl` 20 (px). Fonts: `font-hz-sans` (Inter), `font-hz-mono` (JetBrains Mono). `hz-caps` is the mono uppercase label.
- Shadows: `shadow-hz-1` to `shadow-hz-4`, plus `-btn`, `-inset`, `-key`, `-key-down`, `-tray`, `-well`, `-ai-glow`, `-ai-fill`.

Example: `<div className="bg-hz-surface text-hz-fg rounded-hz-card shadow-hz-1 p-3 text-hz-sm">`.

The stylesheet does not scan your source. It ships the library's classes plus common layout utilities (flex, grid,
gap, padding, margin, sizing, position, overflow, text). For another value, add your own utility or an inline style.

## Tones and variants

- Tones (`Tone`): `neutral`, `accent`, `success`, `warning`, `danger`, `info`, `ai`. They mean things: success done, warning needs attention, danger failed or destructive, ai came from the agent.
- Button variants: `primary`, `accent`, `secondary` (default), `soft`, `ghost`, `danger`, `ai`. One primary or accent per view.

## Themes

`HorizonProvider theme="light" | "dark"` sets `data-hz-theme`; every token switches. Both themes are first-class.
Check each screen in both. Nested providers inherit unset props, so a dark panel inside a light app is one
`<HorizonProvider theme="dark">`. `Portal` re-wraps portalled content in the current theme and density.

## Density

`density="comfortable" | "compact"` sets `data-hz-density`. It changes control, field, key and row heights:

| Token | comfortable | compact |
|---|---|---|
| `control-md` | 30px | 26px |
| `field` | 34px | 30px |
| `key` | 40px | 34px |
| `row` | 26px | 22px |
| `list-row` | 36px | 30px |

Use compact for dense, IDE-like tools; comfortable for settings and forms. Size your own rows and controls with the
spacing tokens (`h-hz-row`, `h-hz-list-row`, `h-hz-control-md`, `h-hz-field`) so they follow the density.

## Motion

- Durations `--hz-dur-1` 120ms, `-2` 180ms, `-3` 260ms, `-press` 90ms. Curves `--hz-ease-out`, `--hz-ease-in-out`, `--hz-ease-spring`.
- Utilities: `hz-transition`, `hz-animate-fade-in`, `-slide-up`, `-pop-in`, `-expand`, `-collapse`, `-spin`, `-shimmer`, `-skeleton`, `hz-shimmer-text`, and more in `motion.css`.
- `reducedMotion` on the provider, or the OS setting, cuts every HorizonUI animation to 1ms. Don't add motion that bypasses these utilities.

## The AI gradient rule

The AI colours `ai-1`, `ai-2`, `ai-3` run from violet to amber. They mark AI at work.

- Live activity uses the gradient or its shimmer: a streaming caret, a running agent's ring, the AI key while an agent runs, a shimmering "working" status. It stops when the activity stops.
- Things from the AI that are not live (the AI button, a "refactor finished" notification, a suggestion badge) use the component's `ai` variant or tone: the AI button is filled with the gradient; tones are one tinted mid-hue with ink text.
- Gradient text uses `ai-text-1` to `ai-text-3`: the same hues darkened in light theme to read at 4.5:1 or better. Fills, rings and the dark theme use `ai-1` to `ai-3`.
- Data visualisation, settings controls and decoration never use it. They stay on ink and the neutral palette.
