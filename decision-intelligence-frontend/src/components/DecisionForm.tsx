import { useMemo, useState } from 'react'

export type DecisionFormData = {
  problemStatement: string
  options: string[]
  constraints: string[]
}

export type DecisionFormProps = {
  onAnalyze: (data: DecisionFormData) => void
  isSubmitting?: boolean
}

function splitCommaSeparated(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function DecisionForm({ onAnalyze, isSubmitting }: DecisionFormProps) {
  const [problemStatement, setProblemStatement] = useState('')
  const [optionsText, setOptionsText] = useState('')
  const [constraintsText, setConstraintsText] = useState('')

  const parsed = useMemo(() => {
    const options = splitCommaSeparated(optionsText)
    const constraints = splitCommaSeparated(constraintsText)
    return { options, constraints }
  }, [optionsText, constraintsText])

  const canSubmit =
    problemStatement.trim().length > 0 && parsed.options.length >= 2 && !isSubmitting

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onAnalyze({
      problemStatement: problemStatement.trim(),
      options: parsed.options,
      constraints: parsed.constraints,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-6"
    >
      <div className="grid gap-2">
        <label htmlFor="problem" className="text-sm font-medium text-slate-200">
          Problem statement
        </label>
        <textarea
          id="problem"
          value={problemStatement}
          onChange={(e) => setProblemStatement(e.target.value)}
          rows={4}
          placeholder="Describe the decision you’re trying to make..."
          className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="options" className="text-sm font-medium text-slate-200">
          Options (comma-separated)
        </label>
        <input
          id="options"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          placeholder="Option A, Option B, Option C"
          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        <div className="text-xs text-slate-400">
          Parsed: {parsed.options.length} option{parsed.options.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="grid gap-2">
        <label htmlFor="constraints" className="text-sm font-medium text-slate-200">
          Constraints (comma-separated)
        </label>
        <input
          id="constraints"
          value={constraintsText}
          onChange={(e) => setConstraintsText(e.target.value)}
          placeholder="Budget, Timeline, Compliance"
          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        <div className="text-xs text-slate-400">
          Parsed: {parsed.constraints.length} constraint
          {parsed.constraints.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="text-xs text-slate-400">
          Tip: include at least <span className="text-slate-300">2 options</span>.
        </div>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
              />
              Analyzing...
            </span>
          ) : (
            'Analyze Decision'
          )}
        </button>
      </div>
    </form>
  )
}

