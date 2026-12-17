export type Bounds = { x: number; y: number; width: number; height: number }

export type ContextMenuItem = {
  id?: string
  label: string
  hint?: string
  action?: string
  disabled?: boolean
  [key: string]: unknown
}

export type ContextMenuState = {
  x: number
  y: number
  title: string
  preview?: string
  items: ContextMenuItem[]
  footer?: string
  width?: number
}

export type OpenMenuOptions = {
  x: number
  y: number
  title?: string
  preview?: string
  items: ContextMenuItem[] | (() => ContextMenuItem[])
  footer?: string
  width?: number
  onSelect?: (item: ContextMenuItem, index: number) => void | Promise<void>
  onError?: (error: unknown, item: ContextMenuItem) => void
  onClose?: () => void
}

export type MenuController = {
  open: (options: OpenMenuOptions) => boolean
  close: () => void
  isOpen: () => boolean
  dispose: () => void
}

export type SelectionInfo = {
  text: string
  bounds?: Bounds
  x: number
  y: number
}

export type SelectionItemsInput = {
  text: string
}

export type SelectionProvider = {
  id?: string
  label?: string
  lookbackMs?: number
  notifyEmpty?: boolean
  items: ContextMenuItem[] | ((selection: SelectionItemsInput) => ContextMenuItem[])
  onSelect: (item: ContextMenuItem, selection: SelectionInfo) => void | Promise<void>
}

export type SelectionHandle = {
  open: (x: number, y: number, text?: string) => boolean
  lastText: () => string | undefined
  close: () => void
  dispose: () => void
}
