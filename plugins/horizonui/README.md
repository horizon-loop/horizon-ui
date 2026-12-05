# HorizonUI skills

Two [Agent Skills](https://agentskills.io) for coding agents:

- `horizonui`: build or change UI with HorizonUI on React, Compose, SwiftUI, GPUI or zgx: components, materials, tokens, density, themes.
- `horizonui-a2ui`: answer with HorizonUI surfaces through A2UI 1.0: messages, the catalog, renderers, validation.

## Claude Code

The repository is a plugin marketplace. Install the plugin; it brings both skills:

```sh
claude plugin marketplace add horizon-loop/horizon-ui
claude plugin install horizonui@horizonui
```

Inside a session, the same is `/plugin marketplace add horizon-loop/horizon-ui` then `/plugin install horizonui@horizonui`.

## Other agents

Copy both folders into the agent's skills folder, in your project or in your home folder:

```sh
git clone --depth 1 https://github.com/horizon-loop/horizon-ui
mkdir -p .agents/skills
cp -R horizon-ui/plugins/horizonui/skills/horizonui horizon-ui/plugins/horizonui/skills/horizonui-a2ui .agents/skills/
```

| Agent | Project folder | Personal folder |
|---|---|---|
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| Cursor | `.cursor/skills/` or `.agents/skills/` | `~/.cursor/skills/` |
| VS Code (Copilot) | `.github/skills/` (unverified) | `~/.copilot/skills/` (unverified) |
| Others that read SKILL.md | `.agents/skills/`, or the tool's documented folder | |

Folder names come from each tool's documentation; check it if the agent does not list the skills.
