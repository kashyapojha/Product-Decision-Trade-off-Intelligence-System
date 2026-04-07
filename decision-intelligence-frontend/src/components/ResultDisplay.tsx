export type ResultDisplayProps = {
  recommendation: string
  reason: string
}

export function ResultDisplay({ recommendation, reason }: ResultDisplayProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
      <h2 className="text-lg font-semibold tracking-tight">Recommendation</h2>
      <div className="mt-3 text-slate-100">
        <div className="text-xl font-bold">{recommendation}</div>
        <p className="mt-2 text-sm text-slate-300">{reason}</p>
      </div>
    </section>
  )
}

