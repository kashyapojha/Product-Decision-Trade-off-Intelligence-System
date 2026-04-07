function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

export function createMockAnalysis({ problem, options, constraints }) {
  const scored = options.map((o, idx) => {
    const base = 6.3 + ((options.length - idx) / Math.max(2, options.length)) * 2.7
    const jitter = (o.length % 7) * 0.2
    const penalty = (constraints?.length ?? 0) * 0.15
    const score = clamp(base + jitter - penalty, 0, 10)
    return { option: o, score: Number(score.toFixed(1)) }
  })

  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]?.option ?? options[0]

  const scores = Object.fromEntries(scored.map((s) => [s.option, s.score]))

  const cost = (s) => (10 - s).toFixed(1)
  const time = (s) => String(Math.round(12 - (s - 5)))
  const risk = (s) => (11 - s).toFixed(1)

  const comparison = [
    {
      factor: 'Cost (lower is better)',
      values: Object.fromEntries(scored.map((s) => [s.option, cost(s.score)])),
    },
    {
      factor: 'Scalability (higher is better)',
      values: Object.fromEntries(scored.map((s) => [s.option, s.score.toFixed(1)])),
    },
    {
      factor: 'Time-to-market (weeks)',
      values: Object.fromEntries(scored.map((s) => [s.option, time(s.score)])),
    },
    {
      factor: 'Implementation risk (lower is better)',
      values: Object.fromEntries(scored.map((s) => [s.option, risk(s.score)])),
    },
  ]

  const constraintsHint =
    constraints?.length ? `Constraints considered: ${constraints.join(', ')}.` : 'No explicit constraints were provided.'

  return {
    recommendation: best,
    reason: `Given the problem "${problem}", "${best}" scores highest across cost, scalability, time-to-market, and risk. ${constraintsHint}`,
    scores,
    comparison,
  }
}

