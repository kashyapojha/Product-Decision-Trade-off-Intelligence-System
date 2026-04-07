export type ScoreCardsProps = {
  scores: Record<string, number>
  title?: string
}

function clampScore(score: number) {
  if (Number.isNaN(score)) return 0
  return Math.max(0, Math.min(10, score))
}

export function ScoreCards({ scores, title = 'Scores' }: ScoreCardsProps) {
  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1])

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map(([option, rawScore]) => {
          const score = clampScore(rawScore)
          return (
            <div
              key={option}
              className="rounded-2xl border border-white/10 bg-slate-950/30 p-4"
            >
              <div className="text-sm font-semibold text-slate-200">
                {option}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <div className="text-2xl font-bold text-slate-100">
                  {score.toFixed(1)}
                </div>
                <div className="text-sm text-slate-400">/ 10</div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{ width: `${(score / 10) * 100}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

