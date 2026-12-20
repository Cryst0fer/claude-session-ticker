# Session Ticker

A Claude Code mod that adds one thin, muted line of session stats just above the prompt box:

```
Session 1h23m · 5h limit 34% · Context 42k/200k (21%) · Sent/Rec 3k/12.3k (90% cached)
```

- **Session**: time since the session started.
- **5h limit**: how much of your plan's 5-hour usage window is used (subscriptions only).
- **Context**: tokens in the context window out of its maximum, and the percentage.
- **Sent/Rec**: input tokens not served from the prompt cache / tokens Claude generated, counted from when the mod loads, with the share of input that was cached.

Each stat appears once Claude Code has a figure for it. Press **Hide** to hide the line, and run `/ticker` to show or hide it again.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install session-ticker --marketplace Cryst0fer/claude-session-ticker
```

Answer `y` to add the marketplace, then pick a scope (user scope loads it in every session).

From a shell:

```bash
claude plugin install session-ticker --marketplace Cryst0fer/claude-session-ticker
```

In the Claude desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Cryst0fer/claude-session-ticker`, then **Add plugin**.

## License

Released into the public domain under [the Unlicense](LICENSE): use it however you like, no credit needed.
