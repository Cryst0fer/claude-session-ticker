import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'session-ticker',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 4,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 4 },
    view: {},
  },
} as const

const MINUTE = 60_000
const SURFACES = ['terminal', 'desktop', 'vscode', 'mobile'] as const

// The engine beneath the plugin: a session 83 minutes old, 42k of a 200k
// window used, the 5-hour limit at 34%.
const engine = (on: On) => {
  on('command.register', () => ({ value: { command: 'ticker' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200_000, tokens: 42_000, percent: 21 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 34 }],
    },
  }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  return mock.clock(on, { now: 83 * MINUTE })
}

const finishTurn = ($: Engine) =>
  $.turn.complete({
    answer: 'done',
    durationMs: 1000,
    isAborted: false,
    turnId: 't1',
    reason: 'answer',
    usage: {
      model: 'claude-opus-5-5',
      input_tokens: 1_000,
      cache_creation_input_tokens: 2_000,
      cache_read_input_tokens: 27_000,
      output_tokens: 12_345,
    },
  })

test('the band shows every stat it has, on every surface', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await finishTurn($)

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /Session/ }))?.text).toBe(
      'Session 1h23m · 5h limit 34% · Context 42k/200k (21%) · Sent/Rec 3k/12.3k (90% cached)',
    )
    await ui.unmount()
  }
})

test('Hide and /ticker toggle it', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  let ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'hide' })
  await ui.unmount()

  ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Session/ })).toBeUndefined()
  await ui.unmount()

  await $.command.run({
    command: 'ticker',
    args: '',
    origin: { kind: 'plugin', name: 'test' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Session/ })).toBeDefined()
  await ui.unmount()
})
