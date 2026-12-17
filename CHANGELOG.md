# Changelog

## 0.1.1 — 2026-12-17

- Fix right-click hit testing for multi-line selections: use the selection's anchor/focus geometry per row (top row suffix, bottom row prefix, middle rows full) instead of only the bounding rectangle. Right-clicking selected text outside the old rectangle now opens the menu, and right-clicking unselected text inside the old rectangle no longer does.

## 0.1.0 — 2026-12-17

- Initial release.
- Adds **Explain…** and **Quote…** actions to the OpenCode TUI selection context menu.
- **Explain…** dispatches the built-in `/btw` side question (`session.aside`) with a configurable prompt built from the selected text.
- **Quote…** inserts a compact `[Quote #n]` marker into the composer (OpenTUI `prompt-part` extmark) that expands to a Markdown blockquote when the prompt is submitted, with a plain-text fallback.
