export type SelectionPoint = { x: number; y: number }

export type SelectionSpan = {
  bounds?: { x: number; y: number; width: number; height: number }
  anchor?: SelectionPoint
  focus?: SelectionPoint
}

export function pointerInSelection(span: SelectionSpan, x: number, y: number): boolean {
  const anchor = span.anchor
  const focus = span.focus
  if (anchor && focus) {
    if (anchor.y === focus.y) {
      return y === anchor.y && x >= Math.min(anchor.x, focus.x) && x <= Math.max(anchor.x, focus.x)
    }
    const topRow = Math.min(anchor.y, focus.y)
    const bottomRow = Math.max(anchor.y, focus.y)
    if (y < topRow || y > bottomRow) return false
    if (y > topRow && y < bottomRow) return true
    // En una selección multilínea, la fila superior selecciona desde el punto de esa fila
    // hasta el final de la línea, y la inferior desde el inicio hasta el punto de esa fila.
    const topPoint = anchor.y < focus.y ? anchor : focus
    const bottomPoint = anchor.y < focus.y ? focus : anchor
    return y === topRow ? x >= topPoint.x : x <= bottomPoint.x
  }
  const bounds = span.bounds
  if (!bounds) return true
  return x >= bounds.x && x < bounds.x + bounds.width && y >= bounds.y && y < bounds.y + bounds.height
}
