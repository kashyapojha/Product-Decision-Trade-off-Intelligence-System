import OpenAI from 'openai'

function safeJsonParse(text) {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' }
  }
}

function clampScore(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return 0
  return Math.max(0, Math.min(10, n))
}

function normalizeResult(result, options) {
  const optSet = new Set(options)
  const scores = typeof result?.scores === 'object' && result?.scores ? result.scores : {}
  const normalizedScores = Object.fromEntries(
    options.map((o) => [o, clampScore(Number(scores[o] ?? 0))]),
  )

  const comparison = Array.isArray(result?.comparison) ? result.comparison : []
  const normalizedComparison = comparison
    .filter((r) => r && typeof r.factor === 'string' && r.values && typeof r.values === 'object')
    .map((r) => ({
      factor: r.factor,
      values: Object.fromEntries(
        options.map((o) => [o, r.values[o] ?? '—']),
      ),
    }))

  const recommendation =
    typeof result?.recommendation === 'string' && optSet.has(result.recommendation)
      ? result.recommendation
      : options[0]

  const reason = typeof result?.reason === 'string' ? result.reason : 'No reason provided.'

  return { recommendation, reason, scores: normalizedScores, comparison: normalizedComparison }
}

export async function createOpenAIAnalysis({ problem, options, constraints }) {
  const openRouterKey = process.env.OPENROUTER_API_KEY
  const openAIKey = process.env.OPENAI_API_KEY
  const apiKey = openRouterKey || openAIKey
  if (!apiKey) throw new Error('OPENROUTER_API_KEY or OPENAI_API_KEY is not set')

  const baseURL = openRouterKey
    ? (process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1')
    : undefined

  const defaultHeaders = openRouterKey
    ? {
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost',
        'X-Title': process.env.OPENROUTER_APP_NAME || 'Decision Intelligence System',
      }
    : undefined

  const client = new OpenAI({ apiKey, baseURL, defaultHeaders })
  const model = openRouterKey
    ? (process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini')
    : (process.env.OPENAI_MODEL || 'gpt-4o-mini')

  const prompt = {
    problem,
    options,
    constraints,
    required_output_schema: {
      recommendation: 'string (must equal one of options)',
      reason: 'string',
      scores: 'object mapping option -> number (0..10)',
      comparison: [
        {
          factor: 'string (e.g., cost, scalability, risk)',
          values: 'object mapping option -> string/number',
        },
      ],
    },
  }

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content:
          'You are a decision intelligence assistant. Return ONLY valid JSON matching the schema. Do not include markdown.',
      },
      { role: 'user', content: JSON.stringify(prompt) },
    ],
  })

  const text = completion.choices[0]?.message?.content ?? ''
  const parsed = safeJsonParse(text)
  if (!parsed.ok) {
    throw new Error(`OpenAI returned non-JSON: ${parsed.error}`)
  }

  return normalizeResult(parsed.value, options)
}

