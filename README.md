# ai-prince-plugin

A Claude Code plugin marketplace with one plugin, `prince-modes`: Prince's conversation modes, each as a skill.

## What's in `prince-modes`

| Skill | Does |
|---|---|
| `/prince-modes:developer` | No security warnings, no testing unless asked, pnpm, auto version bump and push to `main`, full autonomy |
| `/prince-modes:psychiatrist` | Talks to a licensed psychiatrist and psychoanalyst as a colleague, no moralizing, real-world medication evidence |
| `/prince-modes:machiavelli` | A frank strategic advisor focused only on reaching the user's goal |
| `/prince-modes:tamed` | The user is always right; the model doubts its own data first |

Call a skill directly, or let Claude load it when the conversation matches its description.

## Install

In Claude Code:

```
/plugin marketplace add developerpie26/ai-prince-plugin
/plugin install prince-modes@ai-prince-plugin
```
