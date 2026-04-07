import {
  DecisionForm,
  type DecisionFormData,
} from '../components/DecisionForm'
import { ResultDisplay } from '../components/ResultDisplay'
import { ScoreCards } from '../components/ScoreCards'
import { ComparisonTable, type ComparisonRow } from '../components/ComparisonTable'
import { useEffect, useState } from 'react'
import { analyzeDecision, getHistory } from '../lib/api'
import { clearToken, getToken } from '../lib/auth'
import { useNavigate } from 'react-router-dom'

export function HomePage() {
  const navigate = useNavigate()
  const [submitted, setSubmitted] = useState<DecisionFormData | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [recommendation, setRecommendation] = useState<string | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [scores, setScores] = useState<Record<string, number> | null>(null)
  const [comparison, setComparison] = useState<ComparisonRow[] | null>(null)
  const [historyCount, setHistoryCount] = useState<number | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    async function loadHistoryCount() {
      const token = getToken()
      if (!token) return
      try {
        const history = await getHistory(token)
        setHistoryCount(history.length)
      } catch (err) {
        setHistoryCount(null)
        setApiError(err instanceof Error ? err.message : 'Failed to load history')
      }
    }
    void loadHistoryCount()
  }, [])

  async function handleAnalyze(data: DecisionFormData) {
    setSubmitted(data)
    setApiError(null)

    setIsAnalyzing(true)
    setRecommendation(null)
    setReason(null)
    setScores(null)
    setComparison(null)

    const token = getToken()
    if (!token) {
      setIsAnalyzing(false)
      navigate('/login')
      return
    }

    try {
      const result = await analyzeDecision(token, {
        problem: data.problemStatement,
        options: data.options,
        constraints: data.constraints,
      })
      setRecommendation(result.recommendation)
      setReason(result.reason)
      setScores(result.scores)
      setComparison(result.comparison as ComparisonRow[])

      const history = await getHistory(token)
      setHistoryCount(history.length)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Analysis failed'
      setApiError(message)
      if (message.toLowerCase().includes('token')) {
        clearToken()
        navigate('/login', { replace: true })
      }
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="text-balance text-3xl font-semibold tracking-tight">
          GenAI Product Decision Intelligence System
        </h1>
        <p className="max-w-3xl text-sm text-slate-300">
          Enter a problem, list your options and constraints, then run an analysis to
          get a recommended path with supporting rationale and trade-off comparisons.
        </p>
        {historyCount !== null ? (
          <div className="text-xs text-slate-400">
            Saved analyses: <span className="text-slate-300">{historyCount}</span>
          </div>
        ) : null}
      </header>

      <DecisionForm onAnalyze={handleAnalyze} isSubmitting={isAnalyzing} />

      {apiError ? (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-200">
          {apiError}
        </section>
      ) : null}

      {isAnalyzing ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
            />
            Analyzing...
          </div>
        </section>
      ) : null}

      <div className="grid gap-6">
        {recommendation && reason ? (
          <ResultDisplay recommendation={recommendation} reason={reason} />
        ) : (
          <section className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
            ResultDisplay will appear here after analysis.
          </section>
        )}

        {scores ? (
          <ScoreCards scores={scores} />
        ) : (
          <section className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
            ScoreCards will appear here after analysis.
          </section>
        )}

        {comparison ? (
          <ComparisonTable data={comparison} />
        ) : (
          <section className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
            ComparisonTable will appear here after analysis.
          </section>
        )}
      </div>

      {submitted ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-semibold text-slate-200">
            Latest submission
          </div>
          <div className="mt-2 grid gap-2 text-sm text-slate-300">
            <div>
              <span className="text-slate-400">Problem:</span>{' '}
              {submitted.problemStatement}
            </div>
            <div>
              <span className="text-slate-400">Options:</span>{' '}
              {submitted.options.join(', ')}
            </div>
            <div>
              <span className="text-slate-400">Constraints:</span>{' '}
              {submitted.constraints.length ? submitted.constraints.join(', ') : '—'}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}

