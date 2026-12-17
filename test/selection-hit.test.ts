import { describe, expect, test } from "bun:test"
import { pointerInSelection } from "../src/context-menu/hit.ts"

describe("pointerInSelection", () => {
  test("multi-line downward selection: bottom line extends from the start of the line to focus.x", () => {
    // anchor upper-right, focus lower-left (selection dragged downward)
    const span = {
      bounds: { x: 29, y: 3, width: 71, height: 2 },
      anchor: { x: 99, y: 3 },
      focus: { x: 29, y: 4 },
    }
    // selected text on the bottom line, left of the focus (outside the min/max rectangle)
    expect(pointerInSelection(span, 14, 4)).toBe(true)
    // not selected on the bottom line, right of the focus (inside the old rectangle)
    expect(pointerInSelection(span, 49, 4)).toBe(false)
    // top line selected from anchor to the end of the line
    expect(pointerInSelection(span, 120, 3)).toBe(true)
    expect(pointerInSelection(span, 30, 3)).toBe(false)
  })

  test("multi-line upward selection uses the same row geometry as downward selection", () => {
    // anchor lower-left, focus upper-right (selection dragged upward):
    // the point on the top row selects its suffix, the point on the bottom row its prefix
    const span = {
      bounds: { x: 19, y: 5, width: 81, height: 2 },
      anchor: { x: 19, y: 6 },
      focus: { x: 99, y: 5 },
    }
    expect(pointerInSelection(span, 120, 5)).toBe(true)
    expect(pointerInSelection(span, 40, 5)).toBe(false)
    expect(pointerInSelection(span, 5, 6)).toBe(true)
    expect(pointerInSelection(span, 40, 6)).toBe(false)
  })

  test("multi-line selection: middle lines are fully selected", () => {
    const span = {
      bounds: { x: 40, y: 2, width: 21, height: 4 },
      anchor: { x: 40, y: 2 },
      focus: { x: 60, y: 5 },
    }
    expect(pointerInSelection(span, 150, 3)).toBe(true)
    expect(pointerInSelection(span, 5, 4)).toBe(true)
  })

  test("single-line selection uses the horizontal range", () => {
    const span = {
      bounds: { x: 10, y: 7, width: 11, height: 1 },
      anchor: { x: 10, y: 7 },
      focus: { x: 20, y: 7 },
    }
    expect(pointerInSelection(span, 15, 7)).toBe(true)
    expect(pointerInSelection(span, 25, 7)).toBe(false)
    expect(pointerInSelection(span, 15, 8)).toBe(false)
  })

  test("falls back to bounds when anchor/focus are unavailable", () => {
    const span = { bounds: { x: 10, y: 2, width: 5, height: 2 } }
    expect(pointerInSelection(span, 12, 3)).toBe(true)
    expect(pointerInSelection(span, 20, 3)).toBe(false)
  })
})
