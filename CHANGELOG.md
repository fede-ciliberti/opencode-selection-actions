# Changelog

## 0.1.0 — 2026-12-17

- Initial release.
- Adds **Explain…** and **Quote…** actions to the OpenCode TUI selection context menu.
- **Explain…** dispatches the built-in `/btw` side question (`session.aside`) with a configurable prompt built from the selected text.
- **Quote…** inserts a compact `[Quote #n]` marker into the composer (OpenTUI `prompt-part` extmark) that expands to a Markdown blockquote when the prompt is submitted, with a plain-text fallback.
