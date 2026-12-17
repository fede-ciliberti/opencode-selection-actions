/** @jsxImportSource @opentui/solid */
import { createSignal } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import { ContextMenu } from "./menu"
import type { ContextMenuState, MenuController, OpenMenuOptions } from "./types"

const ACTIVE = Symbol.for("opencode.tui.context-menu.active")

type ActiveToken = { close: () => void }
type RendererWithActive = Record<symbol, ActiveToken | undefined>

export function createContextMenu(ctx: Context): MenuController {
  const [state, setState] = createSignal<ContextMenuState>()
  const [index, setIndex] = createSignal(0)
  let selectHandler: OpenMenuOptions["onSelect"]
  let errorHandler: OpenMenuOptions["onError"]
  let closeHandler: OpenMenuOptions["onClose"]
  let token: ActiveToken | undefined
  const uid = `opencode.context-menu.${Math.random().toString(36).slice(2, 10)}`
  const renderer = ctx.renderer as unknown as RendererWithActive

  const clearActive = () => {
    if (token && renderer[ACTIVE] === token) delete renderer[ACTIVE]
    token = undefined
  }

  const close = () => {
    if (!state()) return
    setState(undefined)
    clearActive()
    selectHandler = undefined
    errorHandler = undefined
    const handler = closeHandler
    closeHandler = undefined
    handler?.()
  }

  const move = (delta: number) => {
    const current = state()
    if (!current) return
    const enabled = current.items.flatMap((item, i) => (item.disabled ? [] : [i]))
    if (!enabled.length) return
    const position = enabled.indexOf(index())
    const next = enabled[(position + delta + enabled.length) % enabled.length]
    setIndex(next)
  }

  const choose = (i: number) => {
    const current = state()
    const item = current?.items[i]
    if (!current || !item || item.disabled) return
    const select = selectHandler
    const onError = errorHandler
    close()
    if (!select) return
    const fail = (error: unknown) => {
      if (onError) onError(error, item)
      else console.error("[context-menu] action failed", error)
    }
    try {
      const result = select(item, i)
      if (result && typeof (result as Promise<void>).then === "function") {
        ;(result as Promise<void>).catch(fail)
      }
    } catch (error) {
      fail(error)
    }
  }

  const open = (options: OpenMenuOptions) => {
    const active = renderer[ACTIVE]
    if (active && active !== token) active.close()
    const items = typeof options.items === "function" ? options.items() : options.items
    if (!items.length) return false
    selectHandler = options.onSelect
    errorHandler = options.onError
    closeHandler = options.onClose
    const first = items.findIndex((item) => !item.disabled)
    setIndex(first >= 0 ? first : 0)
    setState({
      x: options.x,
      y: options.y,
      title: options.title ?? "",
      preview: options.preview,
      items,
      footer: options.footer,
      width: options.width,
    })
    token = { close }
    renderer[ACTIVE] = token
    return true
  }

  const disposeSlot = ctx.ui.slot({
    append: "app",
    render: () => (
      <ContextMenu
        ctx={ctx}
        state={state}
        index={index}
        onHover={(i) => {
          const current = state()
          if (current && !current.items[i]?.disabled) setIndex(i)
        }}
        onChoose={choose}
      />
    ),
  })

  ctx.keymap.layer(() => ({
    mode: "base",
    enabled: () => state() !== undefined,
    priority: 30,
    commands: [
      {
        id: `${uid}.up`,
        title: "Context menu: previous",
        group: "Context menu",
        bind: "up",
        run: () => move(-1),
      },
      {
        id: `${uid}.down`,
        title: "Context menu: next",
        group: "Context menu",
        bind: "down",
        run: () => move(1),
      },
      {
        id: `${uid}.enter`,
        title: "Context menu: choose",
        group: "Context menu",
        bind: "enter,return",
        run: () => choose(index()),
      },
      {
        id: `${uid}.escape`,
        title: "Context menu: close",
        group: "Context menu",
        bind: "escape",
        run: () => close(),
      },
    ],
  }))

  return {
    open,
    close,
    isOpen: () => state() !== undefined,
    dispose() {
      close()
      disposeSlot()
    },
  }
}
