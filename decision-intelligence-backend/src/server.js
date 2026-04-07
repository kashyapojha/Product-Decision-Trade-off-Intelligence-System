import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcrypt'
import { query } from './db.js'
import { requireAuth, signToken } from './auth.js'
import { createMockAnalysis } from './mockAnalysis.js'
import { createOpenAIAnalysis } from './openaiAnalysis.js'

const app = express()

function toPublicDbError(err) {
  const pickCode = (e) =>
    typeof e === 'object' && e && 'code' in e ? e.code : null

  // pg may surface connection failures as AggregateError with nested errors
  const code =
    pickCode(err) ??
    (err instanceof AggregateError ? pickCode(err.errors?.[0]) : null)
  if (code === 'ECONNREFUSED') return { status: 503, error: 'Database unavailable' }
  if (code === '28P01') return { status: 500, error: 'Database auth failed (bad credentials)' }
  if (code === '3D000') return { status: 500, error: 'Database does not exist' }
  if (code === '42P01') return { status: 500, error: 'Database tables not initialized (run sql/001_init.sql)' }
  return { status: 500, error: null }
}

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(',').map((s) => s.trim()) ?? [
      'http://localhost:5173',
    ],
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))

app.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1 as ok')
    return res.json({ ok: true, db: 'ok' })
  } catch (err) {
    const mapped = toPublicDbError(err)
    return res.status(mapped.status).json({ ok: false, db: 'error', error: mapped.error ?? 'Health check failed' })
  }
})

app.post('/auth/signup', async (req, res) => {
  try {
    const { email, password } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'email and password are required' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Provide a valid email and password (min 8 chars)' })
    }

    const existing = await query('SELECT id FROM users WHERE email = $1', [
      normalizedEmail,
    ])
    if (existing.rowCount) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const inserted = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [normalizedEmail, passwordHash],
    )

    const userId = inserted.rows[0].id
    const token = signToken({ userId, email: normalizedEmail })
    return res.status(201).json({ token })
  } catch (err) {
    const mapped = toPublicDbError(err)
    // eslint-disable-next-line no-console
    console.error('Signup error:', err)
    return res.status(mapped.status).json({ error: mapped.error ?? 'Signup failed' })
  }
})

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'email and password are required' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const result = await query(
      'SELECT id, email, password_hash FROM users WHERE email = $1',
      [normalizedEmail],
    )
    const user = result.rows[0]
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })

    const ok = await bcrypt.compare(password, user.password_hash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

    const token = signToken({ userId: user.id, email: user.email })
    return res.json({ token })
  } catch (err) {
    const mapped = toPublicDbError(err)
    // eslint-disable-next-line no-console
    console.error('Login error:', err)
    return res.status(mapped.status).json({ error: mapped.error ?? 'Login failed' })
  }
})

app.post('/api/analyze', requireAuth, async (req, res) => {
  try {
    const { problem, options, constraints } = req.body ?? {}

    if (typeof problem !== 'string' || !Array.isArray(options)) {
      return res.status(400).json({
        error: 'problem (string) and options (string[]) are required',
      })
    }

    const cleanedOptions = options
      .filter((o) => typeof o === 'string')
      .map((o) => o.trim())
      .filter(Boolean)

    const cleanedConstraints = Array.isArray(constraints)
      ? constraints
          .filter((c) => typeof c === 'string')
          .map((c) => c.trim())
          .filter(Boolean)
      : []

    if (problem.trim().length === 0 || cleanedOptions.length < 2) {
      return res.status(400).json({
        error:
          'problem must be non-empty and options must contain at least 2 items',
      })
    }

    const input = {
      problem: problem.trim(),
      options: cleanedOptions,
      constraints: cleanedConstraints,
    }

    const result = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY
      ? await createOpenAIAnalysis(input)
      : createMockAnalysis(input)

    await query(
      `INSERT INTO analyses (user_id, problem, options, constraints, result)
       VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb)`,
      [
        req.user.userId,
        problem.trim(),
        JSON.stringify(cleanedOptions),
        JSON.stringify(cleanedConstraints),
        JSON.stringify(result),
      ],
    )

    return res.json(result)
  } catch (err) {
    const mapped = toPublicDbError(err)
    // eslint-disable-next-line no-console
    console.error('Analyze error:', err)
    return res.status(mapped.status).json({ error: mapped.error ?? 'Analysis failed' })
  }
})

app.get('/api/history', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, problem, options, constraints, result, created_at
       FROM analyses
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.userId],
    )

    const history = result.rows.map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      problem: r.problem,
      options: r.options,
      constraints: r.constraints,
      result: r.result,
    }))

    return res.json({ history })
  } catch (err) {
    const mapped = toPublicDbError(err)
    // eslint-disable-next-line no-console
    console.error('History error:', err)
    return res.status(mapped.status).json({ error: mapped.error ?? 'Failed to load history' })
  }
})

// Ensure JSON responses for invalid JSON bodies
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON body' })
  }
  // eslint-disable-next-line no-console
  console.error('Unhandled error:', err)
  return res.status(500).json({ error: 'Internal server error' })
})

const port = Number(process.env.PORT || 3001)
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Decision Intelligence API listening on http://localhost:${port}`)
})

