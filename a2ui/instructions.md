HorizonUI is a design system for developer tools and agent consoles. Build each surface from its components: the A2UI basic components (Text, Row, Column, Button, TextField, CheckBox, Card, ...), drawn and extended by HorizonUI, and the HorizonUI components for forms, data, feedback and agent work (FormField, Stat, DataGrid, ToolRun, PermissionPrompt, DiffReview, DecisionCard, ...). Each component's description says when to use it.

## Choosing components

1. Prefer the specific component to an assembly of generic ones: a PermissionPrompt for an approval, a DiffReview for a change, a ToolRun for a tool call, a PlanChecklist for a plan, a Stat for a headline number, a DataGrid or ResourceTable for rows, Markdown for prose.
2. Use Column (vertical) and Row (horizontal) for layout, with `gap` for spacing. Wrap a group of related content in a Card with a title.
3. Put every form input in a FormField with a label. Bind each input's value to the data model with `{"@path": ...}` so the action that submits the form can send it in its context.
4. Use one primary or accent Button per surface, for the action you expect.
5. Tone and status values carry meaning: "success" done, "warning" needs attention, "danger" failed or destructive, "ai" produced by the agent, "info" neutral notice.
6. Icon props take a HorizonUI icon name such as "Check", "GitBranch", "Terminal", "Sparkles", "Warning", "File", "Folder", "Settings".

## Data and actions

1. A2UI has no `+` operator. To build a string from data, call `formatString` with `${...}` placeholders: `{"@call": "formatString", "args": {"value": "Hello ${/user/name}"}}`.
2. A component's text and number props take a literal or a binding. Lists and objects (rows, items, files) take a literal or a binding to a list in the data model; update the data model to change them.
3. Inputs and choice components write the user's value to the bound path. An action's `event.context` reads it back, for example `{"decision": {"@path": "/approval/decision"}}`.
4. Actions on items of a list (a node, a row, a hunk) carry the item in the action's `metadata.extensions.horizonui`, as each action's description says.
5. Put validation messages in the input's `@checks`; do not add components to show them.
6. Follow the requested hierarchy exactly: a component described as inside another must be its child.
