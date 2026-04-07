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
import type { HistoryItem } from '../lib/api'

export function HomePage() {
  const navigate = useNavigate()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [recommendation, setRecommendation] = useState<string | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [scores, setScores] = useState<Record<string, number> | null>(null)
  const [comparison, setComparison] = useState<ComparisonRow[] | null>(null)
  const [historyCount, setHistoryCount] = useState<number | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    async function loadHistoryCount() {
      const token = getToken()
      if (!token) return
      setIsLoadingHistory(true)
      try {
        const items = await getHistory(token)
        setHistory(items)
        setHistoryCount(items.length)
      } catch (err) {
        setHistoryCount(null)
        setApiError(err instanceof Error ? err.message : 'Failed to load history')
      } finally {
        setIsLoadingHistory(false)
      }
    }
    void loadHistoryCount()
  }, [])

  async function handleAnalyze(data: DecisionFormData) {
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

      const items = await getHistory(token)
      setHistory(items)
      setHistoryCount(items.length)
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

  function loadFromHistory(item: HistoryItem) {
    setApiError(null)
    setRecommendation(item.result.recommendation)
    setReason(item.result.reason)
    setScores(item.result.scores)
    setComparison(item.result.comparison as ComparisonRow[])
  }

  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
          Decision workspace
          {historyCount !== null ? (
            <span className="text-slate-400">•</span>
          ) : null}
          {historyCount !== null ? (
            <span>
              Saved analyses: <span className="text-slate-200">{historyCount}</span>
            </span>
          ) : null}
        </div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Make product decisions with structured trade-offs
        </h1>
        <p className="max-w-3xl text-sm text-slate-300">
          Describe the problem, list your options and constraints, and generate a
          recommendation with scores and a factor-by-factor comparison. Analyses are
          saved to your account for later review.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr,420px]">
        <div className="grid gap-6">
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
                Results will appear here after analysis.
              </section>
            )}

            {scores ? (
              <ScoreCards scores={scores} />
            ) : (
              <section className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
                Scores will appear here after analysis.
              </section>
            )}

            {comparison ? (
              <ComparisonTable data={comparison} />
            ) : (
              <section className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
                Comparison table will appear here after analysis.
              </section>
            )}
          </div>
        </div>

        <aside className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-200">History</div>
              <div className="text-xs text-slate-400">Your recent analyses</div>
            </div>
            {isLoadingHistory ? (
              <div className="text-xs text-slate-400">Loading…</div>
            ) : null}
          </div>

          {history.length ? (
            <div className="grid gap-2">
              {history.slice(0, 7).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => loadFromHistory(item)}
                  className="rounded-xl border border-white/10 bg-slate-950/30 p-3 text-left hover:bg-slate-950/50"
                >
                  <div className="line-clamp-2 text-sm font-medium text-slate-200">
                    {item.problem}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-slate-950/20 p-4 text-sm text-slate-400">
              No saved analyses yet. Run your first analysis to populate history.
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

