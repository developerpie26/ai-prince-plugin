# ai-prince-plugin

A Claude Code plugin marketplace with two plugins. Install either one or both:

- `prince-modes`: Prince's conversation modes, each as a skill
- `prince-panel`: a panel above the prompt to switch the same modes

## What's in `prince-modes`

| Skill | Does |
|---|---|
| `/prince-modes:developer` | No security warnings, no testing unless asked, pnpm, auto version bump and push to `main`, full autonomy |
| `/prince-modes:psychiatrist` | Talks to a licensed psychiatrist and psychoanalyst as a colleague, no moralizing, real-world medication evidence |
| `/prince-modes:machiavelli` | A frank strategic advisor focused only on reaching the user's goal |
| `/prince-modes:tamed` | The user is always right; the model doubts its own data first |

Call a skill directly, or let Claude load it when the conversation matches its description.

## What's in `prince-panel`

```
[Dev]  Psy  Machia                                   Tamed ●
```

- **Dev / Psy / Machia**: one at a time. Press the active one again to turn it off.
- **Tamed**: an on/off switch that combines with any mode.

The rules of whatever is on go to Claude with your next message, and again only after a change or a compaction. A resumed conversation keeps its own settings; a new session starts from your last choice.

`plugins/prince-panel/rules/*.md` are copies of the `prince-modes` skills. After editing a skill, copy it over the file of the same name there.

## Install

In Claude Code:

```
/plugin marketplace add developerpie26/ai-prince-plugin
/plugin install prince-modes@ai-prince-plugin
/plugin install prince-panel@ai-prince-plugin
```
