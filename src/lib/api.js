/**
 * URA API — Streaming + thinking support + auto-retry + OAuth token.
 * Usa proxy locale che gestisce OAuth (bypassa CORS browser).
 * Include auth token HMAC-signed per enforcement server-side.
 */

import { getAuthToken, syncUsageFromHeaders } from './auth'

// In dev usa il proxy Vite, in produzione usa il proxy server separato
const API_ENDPOINT = import.meta.env.PROD
  ? (import.meta.env.VITE_API_URL || 'http://localhost:3211/v1/messages')
  : '/api/chat'
const MAX_RETRIES = 2
const RETRY_DELAYS = [1000, 3000] // ms

// Model mapping - modelli disponibili con Claude Max (aggiornato Apr 2026)
const MODEL_MAP = {
  'opus': 'claude-opus-4-6',
  'opus-4.5': 'claude-opus-4-5-20251101',
  'opus-4': 'claude-opus-4-20250514',
  'sonnet': 'claude-sonnet-4-6',
  'sonnet-4.5': 'claude-sonnet-4-5-20250929',
  'sonnet-4': 'claude-sonnet-4-20250514',
  'haiku': 'claude-haiku-4-5-20251001',
}

// Modelli che supportano thinking adaptive (invece di budget)
const ADAPTIVE_THINKING_MODELS = ['claude-opus-4-6', 'claude-sonnet-4-6']

let abortController = null
let cachedOAuthToken = null

export function stopGeneration() {
  if (abortController) {
    abortController.abort()
    abortController = null
  }
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

// Checks if OAuth auth is available server-side (token never sent to browser)
async function getOAuthStatus() {
  if (cachedOAuthToken && cachedOAuthToken.expiresAt > Date.now() + 60000) {
    return cachedOAuthToken
  }
  try {
    const res = await fetch('/api/claude-token')
    if (res.ok) {
      const data = await res.json()
      if (data.available && data.expiresAt > Date.now()) {
        cachedOAuthToken = data
        return data
      }
    }
  } catch {}
  return null
}

// Streaming con singolo modello (via proxy)
async function streamWithModel({ body, signal, onToken, onThinking, onDone }) {
  const headers = { 'Content-Type': 'application/json' }

  // Include auth token per enforcement server-side
  const authToken = getAuthToken()
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`

  const res = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  })

  if (!res.ok) {
    return { ok: false, status: res.status, error: await res.text() }
  }

  // Sync usage counters from server
  syncUsageFromHeaders(res.headers)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let usage = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6).trim()
      if (data === '[DONE]') { onDone?.(usage); return { ok: true } }

      try {
        const event = JSON.parse(data)
        if (event.type === 'content_block_delta') {
          if (event.delta?.type === 'thinking_delta') onThinking?.(event.delta.thinking)
          else if (event.delta?.text) onToken?.(event.delta.text)
        } else if (event.type === 'message_delta' && event.usage) {
          usage = event.usage
        }
      } catch {}
    }
  }
  onDone?.(usage)
  return { ok: true }
}

export async function streamChat({ messages, model, system, thinking, thinkingBudget, maxTokens, onToken, onThinking, onDone, onError, onRetry, apiKey, webSearch }) {
  abortController = new AbortController()

  const modelId = MODEL_MAP[model] || MODEL_MAP.haiku

  // Body per il proxy - include apiKey se fornita (altrimenti proxy usa OAuth)
  const body = {
    model: modelId,
    max_tokens: maxTokens || 16384,
    stream: true,
    messages,
  }

  // Passa apiKey al proxy se presente
  if (apiKey) body.apiKey = apiKey

  if (system) body.system = system

  if (thinking) {
    // Modelli 4.6 usano thinking adaptive, i vecchi usano budget
    if (ADAPTIVE_THINKING_MODELS.includes(modelId)) {
      body.thinking = { type: 'adaptive' }
    } else {
      body.thinking = { type: 'enabled', budget_tokens: thinkingBudget || 10000 }
    }
  }

  // Web Search tool
  if (webSearch) {
    body.tools = [{ type: 'web_search_20250305', name: 'web_search' }]
  }

  // Retry loop
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await streamWithModel({
        body,
        signal: abortController.signal,
        onToken, onThinking, onDone
      })

      if (result.ok) { abortController = null; return }

      // Rate limit → riprova o fallback a Haiku
      if ((result.status === 429 || result.status === 529) && model !== 'haiku' && model !== 'haiku-3') {
        if (attempt < MAX_RETRIES) {
          onRetry?.(attempt + 1, RETRY_DELAYS[attempt])
          await sleep(RETRY_DELAYS[attempt])
          continue
        }

        // Ultimo tentativo: fallback a Haiku
        onRetry?.('fallback', 0)
        body.model = MODEL_MAP.haiku

        const fallback = await streamWithModel({
          body,
          signal: abortController.signal,
          onToken, onThinking, onDone
        })

        if (fallback.ok) return
        onError?.(parseError(fallback.status, fallback.error, 'haiku'))
        return
      }

      // Auth error
      if (result.status === 401 || result.status === 403) {
        cachedOAuthToken = null
        onError?.('Errore autenticazione. Verifica la connessione o inserisci una API key valida nelle impostazioni.')
        return
      }

      // Altro errore
      onError?.(parseError(result.status, result.error, model))
      return

    } catch (e) {
      if (e.name === 'AbortError') {
        onDone?.(null, true)
        return
      }
      if (attempt < MAX_RETRIES) {
        onRetry?.(attempt + 1, RETRY_DELAYS[attempt])
        await sleep(RETRY_DELAYS[attempt])
        continue
      }
      onError?.(e.message || 'Errore di connessione')
    }
  }
  abortController = null
}

function parseError(status, raw, model) {
  const modelName = { sonnet: 'Sonnet', opus: 'Opus', haiku: 'Haiku', 'haiku-3': 'Haiku 3', 'opus-4.5': 'Opus 4.5' }[model] || model
  const MAP = {
    rate_limit_error: `Rate limit ${modelName} — provo Haiku`,
    overloaded_error: `${modelName} sovraccarico — provo Haiku`,
    authentication_error: 'Errore autenticazione',
    invalid_request_error: 'Richiesta non valida',
    api_error: 'Errore server AI',
    not_found_error: `Modello ${modelName} non trovato`,
  }

  try {
    let j = JSON.parse(raw)
    if (j.error === true && typeof j.message === 'string') {
      try { j = JSON.parse(j.message) } catch {}
    }
    const type = j.error?.type || j.type || ''
    const msg = j.error?.message || j.message || ''
    return MAP[type] || msg || `Errore ${status}`
  } catch {
    if (status === 429) return MAP.rate_limit_error
    if (status === 529) return MAP.overloaded_error
    if (status === 401) return MAP.authentication_error
    return `Errore ${status}`
  }
}

export async function checkHealth() {
  const oauth = await getOAuthStatus()
  return {
    status: oauth ? 'online' : 'no-auth',
    authType: oauth ? 'oauth' : 'none',
    expiresAt: oauth?.expiresAt
  }
}

// Esporta per debug
export async function getTokenInfo() {
  return await getOAuthStatus()
}
