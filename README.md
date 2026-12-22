# ai-prince-plugin

A Claude Code plugin marketplace with one plugin, `prince-modes`: Prince's conversation modes as skills, and a panel above the prompt to switch them.

## Skills

| Skill | Does |
|---|---|
| `/prince-modes:developer` | No security warnings, no testing unless asked, pnpm, auto version bump and push to `main`, full autonomy |
| `/prince-modes:psychiatrist` | Talks to a licensed psychiatrist and psychoanalyst as a colleague, no moralizing, real-world medication evidence |
| `/prince-modes:machiavelli` | A frank strategic advisor focused only on reaching the user's goal |
| `/prince-modes:tamed` | The user is always right; the model doubts its own data first |

Every skill is manual: it loads only when you call it. Claude never loads one by itself.

## Panel

```
[Dev]  Psy  Machia                                   Tamed ●
```

- **Dev / Psy / Machia**: one at a time. Press the active one again to turn it off.
- **Tamed**: an on/off switch that combines with any mode.

Nothing is loaded on its own. Pressing a button runs that skill's slash command in the chat; pressing it again tells Claude to stop applying it. A new session starts with everything off. A skill you call by typing its command does not light its button.

## Install

In Claude Code:

```
/plugin marketplace add developerpie26/ai-prince-plugin
/plugin install prince-modes@ai-prince-plugin
```
