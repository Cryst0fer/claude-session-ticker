import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionContextUsage, SessionRateLimit } from 'claude-code'

import type { TickerStats, TokenTotals } from '../types'
import { SEPARATOR, tickerItems } from './format'

const ZERO: TokenTotals = { output: 0, newInput: 0, cachedInput: 0 }

const stats = atom({ plugin: 'session-ticker', key: 'stats' } as const, null)
const tokens = atom({ plugin: 'session-ticker', key: 'tokens' } as const, ZERO)
const now = atom({ plugin: 'session-ticker', key: 'now' } as const, 0)
const isHidden = atom({ plugin: 'session-ticker', key: 'isHidden' } as const, false)

const fiveHour = (limits: readonly SessionRateLimit[]) =>
  limits.find(limit => limit.kind === 'five_hour')?.percentUsed

const merge = async (
  $: EngineInterface,
  context: SessionContextUsage,
  rateLimits: readonly SessionRateLimit[],
) => {
  const startedAt = (await read($, stats))?.startedAt ?? (await $.session.usage()).startedAt
  await update($, stats, (old): TickerStats => ({
    startedAt,
    contextTokens: context.tokens ?? old?.contextTokens,
    contextWindow: context.window,
    contextPercent: context.tokens !== undefined ? context.percent : old?.contextPercent,
    fiveHourPercent: fiveHour(rateLimits) ?? old?.fiveHourPercent,
  }))
}

const tick = async ($: EngineInterface) => {
  const at = await $.clock.now()
  await update($, now, () => at)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)

    await $.command.register({
      name: 'ticker',
      description: 'Show or hide the session stats ticker',
    })

    const usage = await $.session.usage()
    await update($, stats, old => ({ ...(old ?? {}), startedAt: usage.startedAt, contextWindow: usage.context.window }))
    await merge($, usage.context, usage.rateLimits)
    await tick($)

    // Session time is shown to the minute: a redraw every 30 s is plenty.
    $.clock.every(30_000, () => tick($))

    return result
  })

  on('command.run', { command: 'ticker' }, async $ => {
    const wasHidden = await read($, isHidden)
    await update($, isHidden, () => !wasHidden)
    return { text: wasHidden ? 'Ticker shown.' : 'Ticker hidden. Run /ticker to bring it back.' }
  })

  // The engine's live figures: the context fill and the rate-limit windows.
  on('session.measure', async ($, e, next) => {
    await merge($, e.context, e.rateLimits)
    return next(e)
  })

  // Token counts, summed over every finished turn (subagents' too).
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const used = e.usage

    if (used) {
      await update($, tokens, total => ({
        output: total.output + used.output_tokens,
        newInput: total.newInput + used.input_tokens + used.cache_creation_input_tokens,
        cachedInput: total.cachedInput + used.cache_read_input_tokens,
      }))
    }

    await tick($)

    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    const items = tickerItems(await read($, stats), await read($, tokens), await read($, now))
    if (items.length === 0) return next(e)

    const text = items.join(SEPARATOR)
    const hide = () => update($, isHidden, () => true)

    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" alignItems="center" gap="sm">
        <Box flexGrow={1}>
          <Text dimColor size="caption" wrap="truncate-end">
            {text}
          </Text>
        </Box>
        <Button key="hide" label="Hide" onPress={hide} />
      </Box>
    )
  })
}
