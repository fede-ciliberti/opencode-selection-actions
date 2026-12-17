import type { Context } from "@opencode/plugin/tui/context"
import { createContextMenu } from "./controller"
import { pointerInSelection, type SelectionPoint } from "./hit"
import { previewText } from "./menu"
import type {
  Bounds,
  ContextMenuItem,
  MenuController,
  SelectionHandle,
  SelectionInfo,
  SelectionProvider,
} from "./types"

const HUB = Symbol.for("opencode.tui.context-menu.selection")
let providerCounter = 0

type Snapshot = { text: string; at: number; bounds?: Bounds; anchor?: SelectionPoint; focus?: SelectionPoint }
type Entry = { ctx: Context; provider: SelectionProvider; key: string; label: string }
type Pointer = { button: number; x: number; y: number; preventDefault(): void; stopPropagation(): void }
type Root = {
  _mouseListeners?: Record<string, ((event: Pointer) => void) | undefined>
  onMouseDown?: (event: Pointer) => void
  onMouseUp?: (event: Pointer) => void
  onMouseDrag?: (event: Pointer) => void
}
type Hub = {
  controller: MenuController
  entries: Map<string, Entry>
  ownerKey: string
  open: (x: number, y: number, text: string) => boolean
  last: () => Snapshot | undefined
  cleanup: () => void
}
type RendererWithHub = Record<symbol, Hub | undefined>

const hubOf = (renderer: Context["renderer"]) => (renderer as unknown as RendererWithHub)[HUB]
const setHub = (renderer: Context["renderer"], hub: Hub | undefined) => {
  const target = renderer as unknown as RendererWithHub
  if (hub) target[HUB] = hub
  else delete target[HUB]
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

function buildHub(owner: Context, ownerKey: string, entries: Map<string, Entry>): Hub {
  const renderer = owner.renderer
  const controller = createContextMenu(owner)
  let last: Snapshot | undefined

  const remember = () => {
    const selection = renderer.getSelection() as
      | {
          getSelectedText?: () => string
          bounds?: Bounds
          anchor?: SelectionPoint
          focus?: SelectionPoint
        }
      | null
    const text = selection?.getSelectedText?.()
    if (text && text.trim()) {
      last = {
        text,
        at: Date.now(),
        bounds: selection?.bounds,
        anchor: selection?.anchor,
        focus: selection?.focus,
      }
    }
  }

  const list = () => [...entries.values()]
  const title = () => {
    const labels = [...new Set(list().map((entry) => entry.label).filter(Boolean))]
    return labels.length === 1 ? labels[0]! : "Selection"
  }
  const lookback = () => Math.max(60000, ...list().map((entry) => entry.provider.lookbackMs ?? 0))
  const notifyEmpty = () => list().some((entry) => entry.provider.notifyEmpty !== false)

  const report = (entry: Entry | undefined, error: unknown) => {
    const target = entry?.ctx ?? owner
    target.ui.toast.show({
      title: entry?.label ?? title(),
      message: `Error: ${errorMessage(error)}`,
      variant: "error",
    })
  }

  const combined = (text: string) => {
    const rows: Array<{ item: ContextMenuItem; entry: Entry }> = []
    for (const entry of entries.values()) {
      let items: ContextMenuItem[] = []
      try {
        items =
          typeof entry.provider.items === "function"
            ? entry.provider.items({ text })
            : entry.provider.items
      } catch (error) {
        report(entry, error)
        continue
      }
      for (const item of items ?? []) {
        if (item && typeof item.label === "string") rows.push({ item, entry })
      }
    }
    return rows
  }

  const openMenuAt = (x: number, y: number, text: string, selection: SelectionInfo) => {
    const rows = combined(text)
    if (!rows.length) return false
    return controller.open({
      x,
      y,
      title: `${title()} · ${text.length} chars`,
      preview: previewText(text),
      items: rows.map((row) => row.item),
      onSelect: (item, index) => {
        const row = rows[index]
        if (!row) return
        return row.entry.provider.onSelect(item, selection)
      },
      onError: (error, item) => {
        const row = rows.find((candidate) => candidate.item === item)
        report(row?.entry, error)
      },
    })
  }

  const openAtPointer = (x: number, y: number) => {
    remember()
    const snap = last
    if (!snap || Date.now() - snap.at > lookback()) {
      if (notifyEmpty()) {
        owner.ui.toast.show({
          title: title(),
          message: "Select some text first (the last selection expires)",
          variant: "warning",
          duration: 2500,
        })
      }
      return
    }
    const bounds = snap.bounds
    if (!pointerInSelection(snap, x, y)) return
    openMenuAt(x, y, snap.text, { text: snap.text, bounds, x, y })
  }

  const root = renderer.root as unknown as Root
  const previous = {
    down: root._mouseListeners?.down,
    up: root._mouseListeners?.up,
    drag: root._mouseListeners?.drag,
  }
  const onDrag = (event: Pointer) => {
    previous.drag?.call(root, event)
    remember()
  }
  const onUp = (event: Pointer) => {
    previous.up?.call(root, event)
    if (event.button === 2) {
      event.preventDefault()
      event.stopPropagation()
      openAtPointer(event.x, event.y)
      return
    }
    remember()
  }
  const onDown = (event: Pointer) => {
    previous.down?.call(root, event)
    if (event.button === 2) {
      remember()
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (event.button === 0 && controller.isOpen()) controller.close()
  }
  root.onMouseDrag = onDrag
  root.onMouseUp = onUp
  root.onMouseDown = onDown

  const onSelection = (selection: {
    getSelectedText?: () => string
    bounds?: Bounds
    anchor?: SelectionPoint
    focus?: SelectionPoint
  }) => {
    const text = selection?.getSelectedText?.()
    if (text && text.trim()) {
      last = {
        text,
        at: Date.now(),
        bounds: selection.bounds,
        anchor: selection.anchor,
        focus: selection.focus,
      }
    }
  }
  renderer.on("selection", onSelection)

  const originalClear = renderer.clearSelection.bind(renderer)
  renderer.clearSelection = () => {
    remember()
    originalClear()
  }

  const cleanup = () => {
    controller.dispose()
    renderer.off("selection", onSelection)
    renderer.clearSelection = originalClear
    if (root._mouseListeners?.drag === onDrag) root.onMouseDrag = previous.drag
    if (root._mouseListeners?.up === onUp) root.onMouseUp = previous.up
    if (root._mouseListeners?.down === onDown) root.onMouseDown = previous.down
    if (hubOf(renderer) === hub) setHub(renderer, undefined)
  }

  const hub: Hub = {
    controller,
    entries,
    ownerKey,
    last: () => last,
    open: (x, y, text) => openMenuAt(x, y, text, { text, bounds: last?.bounds, x, y }),
    cleanup,
  }
  setHub(renderer, hub)
  return hub
}

export function registerSelectionItems(ctx: Context, provider: SelectionProvider): SelectionHandle {
  const renderer = ctx.renderer
  const key = `${provider.id ?? "provider"}#${++providerCounter}-${Math.random().toString(36).slice(2, 8)}`
  const entry: Entry = { ctx, provider, key, label: provider.label ?? "Selection" }

  const existing = hubOf(renderer)
  if (existing) existing.entries.set(key, entry)
  else buildHub(ctx, key, new Map([[key, entry]]))

  let disposed = false
  const dispose = () => {
    if (disposed) return
    disposed = true
    const hub = hubOf(renderer)
    if (!hub) return
    hub.entries.delete(key)
    if (hub.entries.size === 0) {
      hub.cleanup()
      return
    }
    if (hub.ownerKey !== key) return
    const remaining = new Map(hub.entries)
    hub.cleanup()
    const next = remaining.entries().next().value as [string, Entry] | undefined
    if (next) buildHub(next[1].ctx, next[0], remaining)
  }

  return {
    open(x, y, text) {
      const hub = hubOf(renderer)
      if (!hub) return false
      const value = text ?? hub.last()?.text
      if (!value) return false
      return hub.open(x, y, value)
    },
    lastText: () => hubOf(renderer)?.last()?.text,
    close: () => hubOf(renderer)?.controller.close(),
    dispose,
  }
}
