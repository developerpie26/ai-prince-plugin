import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'prince-panel',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const PROMPT = { text: 'hi', wait: false, origin: { kind: 'composer' } } as const
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

// Stands for the engine; returns the context each prompt reached the model with.
function engine(on: any, saved: Record<string, unknown> = {}) {
  const contexts: string[][] = []
  mock.store(on, saved)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('fs.read', (_: any, e: any) => ({ value: `---\nname: x\n---\n\nRULES ${String(e.path).split(/[\\/]/).pop()}` }))
  on('prompt.submit', (_: any, e: any) => {
    contexts.push([...(e.context ?? [])])
    return { text: e.text }
  })
  on('session.compact', (_: any, e: any) => ({ messages: e.messages }))
  return contexts
}

test('modes switch, one at a time, and tamed is independent, on every surface', async ($, on) => {
  engine(on)
  await $.session.start(START)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const primary = async () => {
      const out: string[] = []
      for (const key of ['developer', 'psychiatrist', 'machiavelli']) {
        if (((await ui.find({ key })) as any)?.props.variant === 'primary') out.push(key)
      }
      return out
    }
    expect(await primary()).toEqual([])
    await ui.press({ key: 'developer' })
    expect(await primary()).toEqual(['developer'])
    await ui.press({ key: 'tamed' })
    await ui.press({ key: 'machiavelli' })
    expect(await primary()).toEqual(['machiavelli'])
    await ui.press({ key: 'machiavelli' })
    expect(await primary()).toEqual([])
    await ui.press({ key: 'tamed' })
    await ui.unmount()
  }
})

test('rules are sent on a change only, and again after a compaction', async ($, on) => {
  const contexts = engine(on)
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  await $.prompt.submit(PROMPT as any)
  expect(contexts.pop()).toEqual([])

  await ui.press({ key: 'developer' })
  await ui.press({ key: 'tamed' })
  await $.prompt.submit(PROMPT as any)
  let c = contexts.pop()!
  expect(c.length).toBe(2)
  expect(c[0]).toContain('RULES developer.md')
  expect(c[0]).not.toContain('name: x')
  expect(c[1]).toContain('RULES tamed.md')

  await $.prompt.submit(PROMPT as any)
  expect(contexts.pop()).toEqual([])

  await ui.press({ key: 'psychiatrist' })
  await ui.press({ key: 'tamed' })
  await $.prompt.submit(PROMPT as any)
  c = contexts.pop()!
  expect(c.length).toBe(3)
  expect(c[0]).toContain('developer mode is now OFF')
  expect(c[1]).toContain('tamed mode is now OFF')
  expect(c[2]).toContain('RULES psychiatrist.md')

  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'summary', toolUses: [] }] } as any)
  await $.prompt.submit(PROMPT as any)
  c = contexts.pop()!
  expect(c.length).toBe(1)
  expect(c[0]).toContain('RULES psychiatrist.md')
  await ui.unmount()
})

test('a new session starts from the last choice', async ($, on) => {
  const contexts = engine(on, { settings: { mode: 'machiavelli', tamed: true } })
  await $.session.start(START)
  await $.prompt.submit(PROMPT as any)
  const c = contexts.pop()!
  expect(c[0]).toContain('RULES machiavelli.md')
  expect(c[1]).toContain('RULES tamed.md')
})
