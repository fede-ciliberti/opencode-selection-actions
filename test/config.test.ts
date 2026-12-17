import { describe, expect, test } from "bun:test"
import {
  DEFAULT_EXPLAIN_PROMPT,
  explainQuestion,
  formatQuote,
  quoteMarker,
  readConfig,
} from "../src/config.ts"

describe("readConfig", () => {
  test("uses English defaults", () => {
    const config = readConfig({})
    expect(config.label).toBe("Selection")
    expect(config.explain.enabled).toBe(true)
    expect(config.explain.label).toBe("Explain…")
    expect(config.explain.prompt).toBe(DEFAULT_EXPLAIN_PROMPT)
    expect(config.quote.enabled).toBe(true)
    expect(config.quote.label).toBe("Quote…")
    expect(config.quote.marker).toBe("[Quote #{n}]")
  })

  test("reads nested options and preserves explicit false", () => {
    const config = readConfig({
      label: "Texto",
      lookbackMs: 120000,
      notifyEmpty: false,
      explain: { enabled: false, label: "Explicar…", prompt: "Explain {text}" },
      quote: { enabled: true, label: "Citar…", marker: "[Cita {n}]" },
    })
    expect(config.label).toBe("Texto")
    expect(config.lookbackMs).toBe(120000)
    expect(config.notifyEmpty).toBe(false)
    expect(config.explain.enabled).toBe(false)
    expect(config.explain.label).toBe("Explicar…")
    expect(config.quote.label).toBe("Citar…")
    expect(config.quote.marker).toBe("[Cita {n}]")
  })
})

describe("templates", () => {
  test("explainQuestion replaces {text}", () => {
    expect(explainQuestion("Explain: {text}", "concept")).toBe("Explain: concept")
  })

  test("explainQuestion appends selection when placeholder is missing", () => {
    expect(explainQuestion("Explain this", "concept")).toBe("Explain this\n\nconcept")
  })

  test("quoteMarker replaces {n}", () => {
    expect(quoteMarker("[Quote #{n}]", 3)).toBe("[Quote #3]")
    expect(quoteMarker("literal", 2)).toBe("literal")
  })

  test("formatQuote renders a blockquote and keeps blank lines", () => {
    expect(formatQuote("line one\n\nline two")).toBe("> line one\n>\n> line two\n")
  })
})
