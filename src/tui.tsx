/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { Context } from "@opencode/plugin/tui/context"
import { registerSelectionItems } from "./context-menu/index"
import { insertQuote } from "./composer"
import {
  explainQuestion,
  formatQuote,
  quoteMarker,
  readConfig,
  type SelectionActionsConfig,
} from "./config"

function explainSelection(ctx: Context, cfg: SelectionActionsConfig, text: string) {
  const route = ctx.ui.router.current()
  if (route.type !== "session") {
    ctx.ui.toast.show({ title: cfg.label, message: "Open a session first", variant: "warning" })
    return
  }
  const available = ctx.keymap.commands().some((command) => command.id === "session.aside")
  if (!available) {
    ctx.ui.toast.show({
      title: cfg.label,
      message: "The /btw command is not available (is the opencode.btw plugin disabled?)",
      variant: "error",
    })
    return
  }
  ctx.keymap.dispatch("session.aside", explainQuestion(cfg.explain.prompt, text))
}

function quoteSelection(ctx: Context, cfg: SelectionActionsConfig, text: string, index: number) {
  const label = quoteMarker(cfg.quote.marker, index)
  const pasted = formatQuote(text)
  const result = insertQuote(ctx, label, pasted)
  if (!result.ok) {
    ctx.ui.toast.show({
      title: cfg.label,
      message: "Could not find the composer to insert the quote",
      variant: "error",
    })
    return
  }
  if (result.kind === "text") {
    ctx.ui.toast.show({
      title: cfg.label,
      message: "Quote inserted as plain text (the marker is not available in this OpenCode version)",
      variant: "warning",
    })
  }
}

export default Plugin.define({
  id: "selection-actions",
  setup(ctx: Context) {
    if (!ctx?.renderer) return
    if (ctx.options?.enabled === false) return

    const cfg = readConfig(ctx.options ?? {})
    let quoteCount = 0
    const handle = registerSelectionItems(ctx, {
      id: "selection-actions",
      label: cfg.label,
      lookbackMs: cfg.lookbackMs,
      notifyEmpty: cfg.notifyEmpty,
      items: () => {
        const items = []
        if (cfg.explain.enabled) {
          items.push({ id: "explain", label: cfg.explain.label, hint: "btw", action: "explain" })
        }
        if (cfg.quote.enabled) {
          items.push({ id: "quote", label: cfg.quote.label, hint: "composer", action: "quote" })
        }
        return items
      },
      onSelect: (item, selection) => {
        const text = selection.text.trim()
        if (!text) {
          ctx.ui.toast.show({ title: cfg.label, message: "The selection is empty", variant: "warning" })
          return
        }
        if (item.id === "explain" || item.action === "explain") {
          explainSelection(ctx, cfg, text)
          return
        }
        if (item.id === "quote" || item.action === "quote") {
          quoteCount += 1
          quoteSelection(ctx, cfg, text, quoteCount)
        }
      },
    })

    return () => handle.dispose()
  },
})
