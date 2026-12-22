export type Mode = 'developer' | 'psychiatrist' | 'machiavelli'

// One mode at a time, or none. Tamed is separate and combines with any of them.
export type Settings = { mode: Mode | null; tamed: boolean }

declare module 'claude-code' {
  interface PluginState {
    'prince-modes': { settings: Settings }
  }
}
