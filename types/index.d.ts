/** The figures the engine reports, as last read. */
export type TickerStats = {
  /** When the session began, in `$.clock.now()` milliseconds. */
  startedAt: number
  /** Input tokens of the last response, and the window they fill. */
  contextTokens?: number
  contextWindow: number
  contextPercent?: number
  /** The 5-hour rate-limit window's use, 0 to 100; absent off a subscription. */
  fiveHourPercent?: number
}

/** Token counts added up from each finished turn since the mod loaded. */
export type TokenTotals = {
  /** Tokens Claude generated. */
  output: number
  /** Input tokens not served from the cache: uncached plus cache writes. */
  newInput: number
  /** Input tokens the prompt cache served. */
  cachedInput: number
}

declare module 'claude-code' {
  interface PluginState {
    'session-ticker': {
      stats: TickerStats | null
      tokens: TokenTotals
      now: number
      isHidden: boolean
    }
  }
}
