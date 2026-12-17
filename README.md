# opencode-selection-actions

[![npm](https://img.shields.io/npm/v/opencode-selection-actions.svg)](https://www.npmjs.com/package/opencode-selection-actions)

An OpenCode TUI plugin (V2) that adds **Explain…** and **Quote…** actions to the right-click
selection menu.

- **Explain…** asks the built-in `/btw` side question to explain the selected concept briefly and in
  plain terms. The answer opens in the native `/btw` dialog and is not added to the conversation.
- **Quote…** inserts a compact `[Quote #n]` marker into the prompt composer. When the prompt is
  submitted, the marker expands to the selected text as a Markdown blockquote (`> ...`).

## Requirements

- OpenCode V2 TUI with the `cli.json` plugin configuration (tested with OpenCode 2.6.1).
- Explain… needs the built-in `opencode.btw` plugin (`/btw`) enabled.
- Quote… uses the TUI prompt's `prompt-part` extmark (`pasted`/`label`) to expand the marker. If that
  internal contract is unavailable, the plugin falls back to inserting the blockquote as plain text
  and shows a warning toast.

## Installation

Add the plugin to your global `cli.json` (the CLI/TUI config, not `opencode.json`):

```json
{
  "plugins": [
    {
      "package": "opencode-selection-actions",
      "options": {
        "label": "Selection"
      }
    }
  ]
}
```

OpenCode installs plugin packages on launch. After changing `cli.json`, open a new TUI (plugins load
at TUI startup). See [`example-cli.json`](example-cli.json) for a minimal file.

## Usage

1. Drag-select text in the transcript, prompt, or a dialog.
2. Right-click inside the selected text.
3. Choose:
   - **Explain…** — dispatches `/btw` with the configured question (requires an active session). The
     native `/btw` spinner and dialog show the answer; press `c` in the dialog to copy it.
   - **Quote…** — inserts a `[Quote #1]` marker into the composer. Keep writing and submit as usual;
     on submit the marker expands to the quoted blockquote. Editing the marker itself cancels the
     expansion for that marker.

Right-clicking outside the selection bounds does nothing. Right-clicking with no recent selection
shows a warning toast (`Select some text first (the last selection expires)`).

## Options

All options are optional. Defaults are shown below.

```json
{
  "label": "Selection",
  "lookbackMs": 60000,
  "notifyEmpty": true,
  "enabled": true,
  "explain": {
    "enabled": true,
    "label": "Explain…",
    "prompt": "Explain briefly and in simple terms the following concept or passage:\n\n{text}"
  },
  "quote": {
    "enabled": true,
    "label": "Quote…",
    "marker": "[Quote #{n}]"
  }
}
```

| Option | Description |
| --- | --- |
| `label` | Menu title. |
| `lookbackMs` | How long the last captured selection stays valid (milliseconds). |
| `notifyEmpty` | Show a toast when right-clicking with no recent selection. |
| `enabled` | Set to `false` to disable the plugin without removing the config entry. |
| `explain.enabled` | Show or hide the Explain… item. |
| `explain.label` | Label of the Explain… item. |
| `explain.prompt` | Question template passed to `/btw`; `{text}` is replaced by the selected text. If `{text}` is missing, the selection is appended after a blank line. |
| `quote.enabled` | Show or hide the Quote… item. |
| `quote.label` | Label of the Quote… item. |
| `quote.marker` | Marker template; `{n}` is a per-TUI counter. Keep it ASCII so editor cell offsets match the label. |

## Messages

User-facing toast messages emitted by the plugin:

| Message | When |
| --- | --- |
| `Open a session first` | Explain… was triggered outside a session route. |
| `The /btw command is not available (is the opencode.btw plugin disabled?)` | The `session.aside` keymap command is not reachable. |
| `The selection is empty` | The action received empty/whitespace-only text. |
| `Could not find the composer to insert the quote` | No prompt editor was found in the TUI renderer tree. |
| `Quote inserted as plain text (the marker is not available in this OpenCode version)` | The fallback path was used instead of the `prompt-part` marker. |
| `Select some text first (the last selection expires)` | Right-click without a valid recent selection. |

## How it works

- The selection menu comes from a bundled context-menu module (`src/context-menu/`): it captures the
  renderer selection and bounds, multiplexes root mouse handlers, and renders a portal-anchored menu
  above the host dialog. Multiple plugins can register providers into the same combined menu.
- **Explain…** calls `context.keymap.dispatch("session.aside", question)`, the same keymap command the
  built-in `/btw` uses. Note that `dispatch` is fire-and-forget; `/btw` owns its UI and state.
- **Quote…** locates the prompt editor (`renderer.currentFocusedEditor` or a renderable tree search for
  `extmarks.getTypeId("prompt-part") !== null`), inserts the marker text, and creates a virtual
  `prompt-part` extmark with `{ pasted, label }` data. The prompt syncs such marks to `prompt.pasted`
  and expands them to the full text when submitting.
- Both rely on OpenTUI/OpenCode renderer internals (`renderer.root`, `_mouseListeners`,
  `clearSelection`, extmarks) rather than a public composer/quote API. See Limitations.

## Limitations

- **Internal APIs**: selection capture, anchored menus, and the Quote… marker depend on
  OpenTUI/OpenCode internals that may change between versions. Quote… falls back to plain text if the
  extmark path fails.
- **Session required for Explain…**: `/btw` only runs on a session route; outside a session the plugin
  shows a toast.
- **Built-in dependency**: Explain… requires the `opencode.btw` plugin; if it is disabled, the plugin
  reports the missing `session.aside` command.
- **Marker is a prompt feature**: the marker expands only while its `prompt-part` extmark is intact;
  editing or deleting it turns it back into plain text.
- **TUI only**: this package only exports the `./tui` entrypoint; it has no server component.

## Development

```sh
npm install
npm run typecheck
npm test
npm pack --dry-run
```

The package ships TypeScript sources; OpenCode loads `./tui` (`src/tui.tsx`) and transpiles it at
runtime. `src/tui.tsx` is the plugin entrypoint, `src/config.ts` holds options/templates,
`src/composer.ts` handles prompt insertion, and `src/context-menu/` is the bundled selection-menu
module.

## License

[MIT](LICENSE) © Fede Ciliberti
