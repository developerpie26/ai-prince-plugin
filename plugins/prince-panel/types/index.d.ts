export type Mode = 'developer' | 'psychiatrist' | 'machiavelli'

// One mode at a time, or none. Tamed is separate and combines with any of them.
export type Settings = { mode: Mode | null; tamed: boolean }

// `isLoaded` is false until this conversation has settings of its own.
export type Current = Settings & { isLoaded: boolean }

// What the conversation has already been told. `isStale` after a compaction,
// which may have dropped the rules: whatever is on is then sent again.
export type Sent = Settings & { isStale: boolean }

declare module 'claude-code' {
  interface PluginState {
    'prince-panel': { settings: Current; sent: Sent }
  }
}
