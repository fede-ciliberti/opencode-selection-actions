import type { Context } from "@opencode/plugin/tui/context"

type ExtmarkData = {
  pasted: string
  label: string
}

type ExtmarkOptions = {
  start: number
  end: number
  virtual?: boolean
  styleId?: number
  typeId?: number
  priority?: number
  data?: ExtmarkData
}

type Extmarks = {
  create: (options: ExtmarkOptions) => number
  getTypeId: (name: string) => number | null
  registerType: (name: string) => number
  getAllForTypeId?: (typeId: number) => Array<{ data?: unknown }>
}

type ComposerEditor = {
  insertText: (text: string) => void
  extmarks?: Extmarks
  cursorOffset?: number
  syntaxStyle?: { getStyleId?: (name: string) => number | null } | null
  getChildren?: () => unknown[]
  gotoBufferEnd?: () => void
  invalidateIntrinsicSize?: () => void
  focus?: () => void
}

const PROMPT_PART_TYPE = "prompt-part"

function isComposer(node: ComposerEditor): boolean {
  if (typeof node.insertText !== "function" || !node.extmarks) return false
  if (typeof node.extmarks.getTypeId !== "function" || typeof node.extmarks.create !== "function") return false
  try {
    return node.extmarks.getTypeId(PROMPT_PART_TYPE) !== null
  } catch {
    return false
  }
}

function findComposer(node: unknown, depth = 0): ComposerEditor | null {
  if (!node || depth > 14) return null
  const candidate = node as ComposerEditor
  if (isComposer(candidate)) return candidate
  const children = typeof candidate.getChildren === "function" ? candidate.getChildren() : []
  for (const child of children) {
    const found = findComposer(child, depth + 1)
    if (found) return found
  }
  return null
}

export function findPromptEditor(ctx: Context): ComposerEditor | null {
  const focused = ctx.renderer.currentFocusedEditor as unknown as ComposerEditor | null
  if (focused && isComposer(focused)) return focused
  const found = findComposer(ctx.renderer.root)
  if (found) return found
  if (focused && typeof focused.insertText === "function") return focused
  return null
}

function followUp(ctx: Context, editor: ComposerEditor) {
  try {
    editor.invalidateIntrinsicSize?.()
  } catch {}
  try {
    editor.gotoBufferEnd?.()
  } catch {}
  try {
    ctx.renderer.requestRender?.()
  } catch {}
}

export type QuoteResult =
  | { ok: true; kind: "marker"; label: string }
  | { ok: true; kind: "text" }
  | { ok: false; reason: "no-composer" }

export function insertQuote(ctx: Context, label: string, pasted: string): QuoteResult {
  const editor = findPromptEditor(ctx)
  if (!editor) return { ok: false, reason: "no-composer" }
  const extmarks = editor.extmarks
  if (extmarks && typeof extmarks.create === "function") {
    try {
      const typeId = extmarks.getTypeId(PROMPT_PART_TYPE) ?? extmarks.registerType(PROMPT_PART_TYPE)
      const styleId = editor.syntaxStyle?.getStyleId?.("extmark.paste") ?? undefined
      const start = editor.cursorOffset ?? 0
      editor.insertText(`${label} `)
      const end = start + label.length
      extmarks.create({
        start,
        end,
        virtual: true,
        styleId,
        typeId,
        data: { pasted, label },
      })
      followUp(ctx, editor)
      return { ok: true, kind: "marker", label }
    } catch {
      // cae al fallback de texto si el contrato interno cambió
    }
  }
  try {
    editor.insertText(`${pasted} `)
    followUp(ctx, editor)
    return { ok: true, kind: "text" }
  } catch {
    return { ok: false, reason: "no-composer" }
  }
}
