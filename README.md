# claude-ringer

A Claude Code plugin that **rings, shows a desktop notification, and speaks aloud**
the moment Claude finishes responding — or needs your input. Cross-platform:
macOS, Linux, and Windows.

| Event | What happens |
|-------|--------------|
| Claude **finishes** responding | Triple chime + desktop banner *"Finished responding"* + voice *"Claude is done"* |
| Claude **needs input** (permission prompt / question) | Single chime + desktop banner *"Needs your input"* + voice *"Claude needs your input"* |

It runs as an **async** hook, so it never delays your turn, and it degrades
gracefully — if a tool isn't installed it just skips that part.

## Install

```text
/plugin marketplace add ARjunVirk/claude-ringer
/plugin install claude-ringer
```

Replace `ARjunVirk/claude-ringer` with the `owner/repo` you publish this to.
After install, restart Claude Code (or open `/hooks` once) so the hooks load.

## Requirements by platform

Everything is best-effort; missing tools are skipped silently.

- **macOS** — works out of the box (`afplay`, `say`, `osascript`). For nicer,
  non-suppressible banners: `brew install terminal-notifier` (auto-detected).
- **Linux** — desktop banners need `notify-send` (`libnotify-bin`). Sound uses
  `paplay` / `pw-play` / `canberra-gtk-play`. Voice uses `spd-say` or `espeak`.
- **Windows** — uses built-in PowerShell (balloon tip, `[console]::beep`, and
  `System.Speech`). No extra installs.

## Customize

Set environment variables (e.g. in your Claude Code `settings.json` `env` block):

| Variable | Effect |
|----------|--------|
| `CLAUDE_RINGER_SOUND=0`  | Disable the chime |
| `CLAUDE_RINGER_NOTIFY=0` | Disable the desktop banner |
| `CLAUDE_RINGER_SPEAK=0`  | Disable the spoken announcement |

To change sounds/wording, edit `plugins/claude-ringer/scripts/notify.mjs`.

## How it works

The plugin registers `Stop` and `Notification` hooks (`plugins/claude-ringer/hooks/hooks.json`)
that run `notify.mjs` via Node — guaranteed present wherever Claude Code runs —
in exec form, so there's no cross-platform shell-quoting to worry about. The
script detects the OS and picks the right notification tools.

## License

MIT — see [LICENSE](LICENSE).
