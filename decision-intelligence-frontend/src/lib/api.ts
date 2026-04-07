import { API_BASE_URL } from './config'

export type AuthResponse = { token: string }

export type AnalyzeRequest = {
  problem: string
  options: string[]
  constraints: string[]
}

export type AnalysisResult = {
  recommendation: string
  reason: string
  scores: Record<string, number>
  comparison: Array<{
    factor: string
    values: Record<string, string | number | null | undefined>
  }>
}

export type HistoryItem = {
  id: string | number
  createdAt: string
  problem: string
  options: string[]
  constraints: string[]
  result: AnalysisResult
}

async function request<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const url = `${API_BASE_URL}${path}`
  const headers = new Headers(init.headers)
  if (!headers.has('content-type')) headers.set('content-type', 'application/json')
  if (init.token) headers.set('authorization', `Bearer ${init.token}`)

  const res = await fetch(url, { ...init, headers })
  const text = await res.text()
  const data = text ? (JSON.parse(text) as unknown) : null

  if (!res.ok) {
    const message =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`
    throw new Error(message)
  }
  return data as T
}

export function signup(email: string, password: string) {
  return request<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function login(email: string, password: string) {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function analyzeDecision(token: string, payload: AnalyzeRequest) {
  return request<AnalysisResult>('/api/analyze', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  })
}

export async function getHistory(token: string) {
  const res = await request<{ history: HistoryItem[] }>('/api/history', {
    method: 'GET',
    token,
  })
  return res.history
}

