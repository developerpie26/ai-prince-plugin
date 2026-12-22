import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Current, Mode, Sent, Settings } from '../types'

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'developer', label: 'Dev' },
  { mode: 'psychiatrist', label: 'Psy' },
  { mode: 'machiavelli', label: 'Machia' },
]

const OFF: Settings = { mode: null, tamed: false }
const NOT_LOADED: Current = { ...OFF, isLoaded: false }
const NOTHING_SENT: Sent = { ...OFF, isStale: false }

const settings = atom({ plugin: 'prince-panel', key: 'settings' } as const, NOT_LOADED)
const sent = atom({ plugin: 'prince-panel', key: 'sent' } as const, NOTHING_SENT)

function parse(value: unknown): Settings {
  const v = (value ?? {}) as Partial<Settings>
  return {
    mode: MODES.find(m => m.mode === v.mode)?.mode ?? null,
    tamed: v.tamed === true,
  }
}

async function change($: EngineInterface, fn: (s: Settings) => Partial<Settings>) {
  const { mode, tamed } = await update($, settings, s => ({ ...s, ...fn(s), isLoaded: true }), { lasts: 'transcript' })
  // The last choice is where the next new session starts.
  await $.store.set('settings', { mode, tamed })
}

// rules/<name>.md is a copy of the prince-modes skill of that name.
async function rules($: EngineInterface, name: Mode | 'tamed') {
  const text = await $.fs.read(`${$.plugin.root}/rules/${name}.md`)
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim()
  return `# ${name} mode is ON: follow these rules from now on, until told it is off\n\n${body}`
}

const off = (name: string) => `# ${name} mode is now OFF: stop applying its rules.`

const switchSvg = (isOn: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="16" viewBox="0 0 30 16">` +
  `<rect width="30" height="16" rx="8" fill="${isOn ? '#d9534f' : '#8a8a8a'}"/>` +
  `<circle cx="${isOn ? 22 : 8}" cy="8" r="6" fill="#ffffff"/></svg>`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // A resumed conversation already has its own settings back.
    if (!(await read($, settings)).isLoaded) {
      const saved = parse(await $.store.get('settings'))
      await update($, settings, s => (s.isLoaded ? s : { ...saved, isLoaded: true }), { lasts: 'transcript' })
    }
    return next(e)
  })

  // Rules go in beside the prompt only when something changed, not every turn.
  on('prompt.submit', async ($, e, next) => {
    const { mode, tamed } = await read($, settings)
    const now: Settings = { mode, tamed }
    const was = await read($, sent)
    const context: string[] = []

    if (was.mode && was.mode !== now.mode) context.push(off(was.mode))
    if (was.tamed && !now.tamed) context.push(off('tamed'))
    if (now.mode && (was.isStale || was.mode !== now.mode)) context.push(await rules($, now.mode))
    if (now.tamed && (was.isStale || !was.tamed)) context.push(await rules($, 'tamed'))

    if (context.length === 0) return next(e)

    const result = await next({ ...e, context: [...(e.context ?? []), ...context] })
    // A dropped prompt told the conversation nothing.
    if (!('drop' in result && result.drop !== undefined)) {
      await update($, sent, () => ({ ...now, isStale: false }), { lasts: 'transcript' })
    }
    return result
  })

  on('session.compact', async ($, e, next) => {
    const result = await next(e)
    const isInstalled = e.trigger !== 'precompute' && !e.agentId && result.skip === undefined
    if (isInstalled) await update($, sent, s => ({ ...s, isStale: true }), { lasts: 'transcript' })
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const s = await read($, settings)
    const { Box, Button, Text } = $.ui.resolve(e)
    const toggleTamed = () => change($, v => ({ tamed: !v.tamed }))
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
            onPress={() => change($, v => ({ mode: v.mode === mode ? null : mode }))}
          />
        ))}
        <Box flexGrow={1} />
        {tamed}
      </Box>
    )
  })
}
