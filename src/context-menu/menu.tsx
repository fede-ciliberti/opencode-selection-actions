/** @jsxImportSource @opentui/solid */
import { For, Show, createMemo, onCleanup, type Accessor } from "solid-js"
import { Portal } from "@opentui/solid"
import { RGBA } from "@opentui/core"
import type { Context } from "@opencode/plugin/tui/context"
import type { ContextMenuState } from "./types"

type PortalContainer = {
  position?: string
  left?: number
  top?: number
  zIndex?: number
  destroyRecursively?: () => void
}

const transparent = RGBA.fromInts(0, 0, 0, 0)
const WIDTH = 48
const Z_INDEX = 3500
const DEFAULT_FOOTER = "↑↓ enter · esc · click"

function opaque(color: { r: number; g: number; b: number }) {
  return RGBA.fromValues(color.r, color.g, color.b, 1)
}

export function palette(theme: Context["theme"]) {
  return {
    text: theme.text.base,
    muted: theme.text.muted,
    panel: opaque(theme.background.raised.base),
    row: opaque(theme.background.raised.high),
    border: theme.hue.accent[200],
    accent: theme.hue.accent[200],
    error: theme.text.feedback.error.base,
    warning: theme.text.feedback.warning.base,
  }
}

export function previewText(text: string, max = 38): string {
  const first = text.split(/\r?\n/).find((line) => line.trim().length > 0) ?? text
  const flat = first.replace(/\s+/g, " ").trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function geometry(state: ContextMenuState, cols: number, rows: number) {
  const width = Math.min(state.width ?? WIDTH, cols)
  const header = (state.title ? 1 : 0) + (state.preview ? 1 : 0)
  const footer = (state.footer ?? DEFAULT_FOOTER) === "" ? 0 : 1
  const height = Math.min(state.items.length + header + footer + 2, rows)
  const left = Math.max(0, Math.min(state.x, cols - width))
  const below = state.y + 1
  const top = below + height <= rows ? below : Math.max(0, state.y - height)
  return { left, top, width, height }
}

export function ContextMenu(props: {
  ctx: Context
  state: () => ContextMenuState | undefined
  index: () => number
  onHover: (index: number) => void
  onChoose: (index: number) => void
}) {
  const skin = () => palette(props.ctx.theme)
  let container: PortalContainer | undefined

  onCleanup(() => {
    const target = container
    container = undefined
    process.nextTick(() => target?.destroyRecursively?.())
  })

  const box = createMemo(() => {
    const state = props.state()
    if (!state) return undefined
    return geometry(state, props.ctx.renderer.width, props.ctx.renderer.height)
  })

  return (
    <Portal
      mount={props.ctx.renderer.root as never}
      ref={(element: PortalContainer) => {
        container = element
        element.position = "absolute"
        element.left = 0
        element.top = 0
        element.zIndex = Z_INDEX
      }}
    >
      <Show when={props.state()}>
        {(state: Accessor<ContextMenuState>) => {
          const footer = () => state().footer ?? DEFAULT_FOOTER
          return (
            <box
              position="absolute"
              left={box()?.left ?? 0}
              top={box()?.top ?? 0}
              width={box()?.width ?? WIDTH}
              height={box()?.height ?? 1}
              overflow="hidden"
              flexDirection="column"
              border
              borderStyle="rounded"
              borderColor={skin().border}
              backgroundColor={skin().panel}
              onMouseDown={(event: { stopPropagation: () => void }) => event.stopPropagation()}
              onMouseUp={(event: { stopPropagation: () => void }) => event.stopPropagation()}
            >
              <Show when={state().title || state().preview}>
                <box paddingLeft={1} paddingRight={1} flexDirection="column" flexShrink={0}>
                  <Show when={state().title}>
                    <text fg={skin().accent} wrapMode="none">
                      {state().title}
                    </text>
                  </Show>
                  <Show when={state().preview}>
                    <text fg={skin().muted} wrapMode="none">
                      {state().preview}
                    </text>
                  </Show>
                </box>
              </Show>
              <For each={state().items}>
                {(item, itemIndex) => {
                  const active = () => !item.disabled && props.index() === itemIndex()
                  return (
                    <box
                      height={1}
                      flexShrink={0}
                      paddingLeft={1}
                      paddingRight={1}
                      backgroundColor={active() ? skin().row : transparent}
                      onMouseOver={() => {
                        if (!item.disabled) props.onHover(itemIndex())
                      }}
                      onMouseDown={(event: { stopPropagation: () => void }) => event.stopPropagation()}
                      onMouseUp={(event: { button?: number; stopPropagation: () => void }) => {
                        event.stopPropagation()
                        if ((event.button ?? 0) === 0 && !item.disabled) props.onChoose(itemIndex())
                      }}
                    >
                      <box flexDirection="row" justifyContent="space-between" gap={1}>
                        <text
                          fg={item.disabled ? skin().muted : active() ? skin().text : skin().muted}
                          wrapMode="none"
                        >
                          {item.label}
                        </text>
                        <Show when={item.hint}>
                          <text fg={skin().muted} wrapMode="none">
                            {item.hint}
                          </text>
                        </Show>
                      </box>
                    </box>
                  )
                }}
              </For>
              <Show when={footer() !== ""}>
                <box paddingLeft={1} flexShrink={0}>
                  <text fg={skin().muted} wrapMode="none">
                    {footer()}
                  </text>
                </box>
              </Show>
            </box>
          )
        }}
      </Show>
    </Portal>
  )
}
