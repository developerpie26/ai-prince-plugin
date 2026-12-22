import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Mode, Settings } from '../types'

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'developer', label: 'Dev' },
  { mode: 'psychiatrist', label: 'Psy' },
  { mode: 'machiavelli', label: 'Machia' },
]

const OFF: Settings = { mode: null, tamed: false }

// What this conversation has loaded. A new session starts with everything off.
const settings = atom({ plugin: 'prince-panel', key: 'settings' } as const, OFF)

const CONFIRM = 'Only confirm in one short line, then wait for my next message.'
const offText = (name: string) => `${name} mode is OFF: stop applying its rules.`

// Turning on runs the skill's own slash command, as if typed. Turning off says so in the chat.
async function press($: EngineInterface, name: Mode | 'tamed') {
  const was = await read($, settings)
  const isOn = name === 'tamed' ? was.tamed : was.mode === name
  const now: Settings = name === 'tamed' ? { ...was, tamed: !isOn } : { ...was, mode: isOn ? null : name }
  await update($, settings, () => now, { lasts: 'transcript' })
  try {
    if (isOn) {
      await $.prompt.submit({ text: `${offText(name)} ${CONFIRM}`, asUser: true, consent: `Turned ${name} off` })
    } else {
      const replaced = name !== 'tamed' && was.mode ? `${offText(was.mode)} ` : ''
      await $.command.run({ command: `prince-modes:${name}`, args: `${replaced}${CONFIRM}` })
    }
  } catch {
    await update($, settings, () => was, { lasts: 'transcript' })
    $.ui.toast(isOn ? `Could not turn ${name} off` : `Could not load prince-modes:${name}. Is prince-modes installed?`)
  }
}

const switchSvg = (isOn: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="16" viewBox="0 0 30 16">` +
  `<rect width="30" height="16" rx="8" fill="${isOn ? '#d9534f' : '#8a8a8a'}"/>` +
  `<circle cx="${isOn ? 22 : 8}" cy="8" r="6" fill="#ffffff"/></svg>`

export const register: Register = on => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const s = await read($, settings)
    const { Box, Button, Text } = $.ui.resolve(e)
    const toggleTamed = () => press($, 'tamed')
    const label = `Tamed: ${s.tamed ? 'on' : 'off'}`

    let tamed
    if (e.surface === 'desktop') {
      const { Svg } = $.ui.resolve(e)
      tamed = (
        <Button key="tamed" plain label={label} onPress={toggleTamed}>
          <Box flexDirection="row" alignItems="center" gap={1}>
            <Text dimColor={!s.tamed}>Tamed</Text>
            <Svg source={switchSvg(s.tamed)} alt={s.tamed ? 'on' : 'off'} width={30} height={16} />
          </Box>
        </Button>
      )
    } else if (e.surface === 'terminal') {
      tamed = (
        <Button key="tamed" plain onPress={toggleTamed}>
          <Text dimColor={!s.tamed}>Tamed </Text>
          <Text color={s.tamed ? 'error' : 'inactive'}>{s.tamed ? '━━●' : '●━━'}</Text>
        </Button>
      )
    } else {
      tamed = <Button key="tamed" label={label} variant={s.tamed ? 'primary' : 'secondary'} onPress={toggleTamed} />
    }

    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {MODES.map(({ mode, label }) => (
          <Button
            key={mode}
            label={label}
            variant={s.mode === mode ? 'primary' : 'secondary'}
            dimColor={s.mode !== mode}
            // Pressing the active mode turns it off.
            onPress={() => press($, mode)}
          />
        ))}
        <Box flexGrow={1} />
        {tamed}
      </Box>
    )
  })
}
