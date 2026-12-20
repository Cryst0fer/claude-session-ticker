import type { TickerStats, TokenTotals } from '../types'

/** 950 → "950", 12_345 → "12.3k", 200_000 → "200k", 1_234_567 → "1.2M". */
export const compact = (n: number): string => {
  if (n < 1000) return String(Math.round(n))
  if (n < 1_000_000) {
    const k = n / 1000
    return `${k < 100 ? k.toFixed(1).replace(/\.0$/, '') : Math.round(k)}k`
  }
  const m = n / 1_000_000
  return `${m < 100 ? m.toFixed(1).replace(/\.0$/, '') : Math.round(m)}M`
}

/** 75_000 ms → "1m", 4_980_000 → "1h23m". */
export const duration = (ms: number): string => {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}h${minutes % 60}m` : `${minutes}m`
}

/** The ticker's items, each left out when the engine has no figure for it. */
export const tickerItems = (
  stats: TickerStats | null,
  tokens: TokenTotals,
  now: number,
): string[] => {
  const items: string[] = []
  if (stats === null) return items

  items.push(`Session ${duration(now - stats.startedAt)}`)

  if (stats.fiveHourPercent !== undefined) {
    items.push(`5h limit ${Math.round(stats.fiveHourPercent)}%`)
  }

  if (stats.contextTokens !== undefined) {
    const percent = stats.contextPercent ?? Math.round((stats.contextTokens / stats.contextWindow) * 100)
    items.push(`Context ${compact(stats.contextTokens)}/${compact(stats.contextWindow)} (${percent}%)`)
  }

  // Sent counts only the input not served from the prompt cache; the share
  // that was cached follows in parentheses, as Context's percentage does.
  const allInput = tokens.newInput + tokens.cachedInput
  if (allInput > 0 || tokens.output > 0) {
    const cached = allInput > 0 ? ` (${Math.round((tokens.cachedInput / allInput) * 100)}% cached)` : ''
    items.push(`Sent/Rec ${compact(tokens.newInput)}/${compact(tokens.output)}${cached}`)
  }

  return items
}

export const SEPARATOR = ' · '
