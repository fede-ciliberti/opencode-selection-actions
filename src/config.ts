export type SelectionActionsConfig = {
  label: string
  lookbackMs: number
  notifyEmpty: boolean
  explain: {
    enabled: boolean
    label: string
    prompt: string
  }
  quote: {
    enabled: boolean
    label: string
    marker: string
  }
}

export type RawOptions = Readonly<Record<string, any>>

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

function record(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, any>) : {}
}

export const DEFAULT_EXPLAIN_PROMPT =
  "Explain briefly and in simple terms the following concept or passage:\n\n{text}"

export function readConfig(options: RawOptions): SelectionActionsConfig {
  const explain = record(options.explain)
  const quote = record(options.quote)
  const lookbackMs = options.lookbackMs
  return {
    label: text(options.label, "Selection"),
    lookbackMs: typeof lookbackMs === "number" && lookbackMs > 0 ? lookbackMs : 60000,
    notifyEmpty: bool(options.notifyEmpty, true),
    explain: {
      enabled: bool(explain.enabled, true),
      label: text(explain.label, "Explain…"),
      prompt: text(explain.prompt, DEFAULT_EXPLAIN_PROMPT),
    },
    quote: {
      enabled: bool(quote.enabled, true),
      label: text(quote.label, "Quote…"),
      marker: text(quote.marker, "[Quote #{n}]"),
    },
  }
}

export function explainQuestion(template: string, selection: string): string {
  if (template.includes("{text}")) return template.split("{text}").join(selection)
  return `${template}\n\n${selection}`
}

export function quoteMarker(template: string, index: number): string {
  return template.split("{n}").join(String(index))
}

export function formatQuote(text: string): string {
  return (
    text
      .split(/\r?\n/)
      .map((line) => (line.length ? `> ${line}` : ">"))
      .join("\n") + "\n"
  )
}
