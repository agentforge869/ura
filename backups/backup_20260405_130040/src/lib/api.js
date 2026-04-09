/**
 * URA API — Streaming + thinking support + auto-retry + OAuth token.
 */

const PROXY_API = '/v1'
const ANTHROPIC_API = 'https://api.anthropic.com/v1'
const MAX_RETRIES = 2
const RETRY_DELAYS = [1000, 3000] // ms

// Model mapping
const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-6',
  opus: 'claude-opus-4-6',
  haiku: 'claude-haiku-4-5-20251001',
}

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

// Ottiene il token OAuth da Claude Code (se disponibile)
async function getOAuthToken() {
  if (cachedOAuthToken && cachedOAuthToken.expiresAt > Date.now()) {
    return cachedOAuthToken.token
  }
  try {
    const res = await fetch('/api/claude-token')
    if (res.ok) {
      const data = await res.json()
      if (data.token && data.expiresAt > Date.now()) {
        cachedOAuthToken = data
        return data.token
      }
    }
  } catch {}
  return null
}

// Streaming con singolo modello
async function streamWithModel({ apiUrl, headers, body, signal, onToken, onThinking, onDone }) {
  const res = await fetch(`${apiUrl}/messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  })

  if (!res.ok) {
    return { ok: false, status: res.status, error: await res.text() }
  }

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

  // API key esplicita = chiamata diretta, altrimenti proxy
  const isDirect = !!apiKey
  const apiUrl = isDirect ? ANTHROPIC_API : PROXY_API
  const modelId = isDirect ? (MODEL_MAP[model] || model) : (model || 'haiku')

  const body = {
    model: modelId,
    max_tokens: maxTokens || 16384,
    stream: true,
    messages,
  }
  if (system) body.system = system
  if (thinking) {
    body.thinking = { type: 'enabled', budget_tokens: thinkingBudget || 10000 }
  }

  // Web Search: passa flag al proxy (gestisce server-side)
  // O se API key diretta, aggiungi tool
  if (webSearch) {
    if (isDirect) {
      body.tools = [{ type: 'web_search_20250305', name: 'web_search' }]
    } else {
      body.webSearch = true  // Il proxy gestirà
    }
  }

  const headers = { 'Content-Type': 'application/json' }
  if (isDirect) {
    headers['x-api-key'] = apiKey
    headers['anthropic-version'] = '2023-06-01'
    headers['anthropic-dangerous-direct-browser-access'] = 'true'
    if (webSearch) {
      headers['anthropic-beta'] = 'web-search-2025-03-05'
    }
  }

  // Retry loop
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await streamWithModel({
        apiUrl, headers, body,
        signal: abortController.signal,
        onToken, onThinking, onDone
      })

      if (result.ok) return

      // Rate limit → prova fallback a Haiku
      if ((result.status === 429 || result.status === 529) && model !== 'haiku') {
        if (attempt < MAX_RETRIES) {
          onRetry?.(attempt + 1, RETRY_DELAYS[attempt])
          await sleep(RETRY_DELAYS[attempt])
          continue
        }

        // Ultimo tentativo: fallback a Haiku
        onRetry?.('fallback', 0)
        body.model = isDirect ? MODEL_MAP.haiku : 'haiku'

        const fallback = await streamWithModel({
          apiUrl, headers, body,
          signal: abortController.signal,
          onToken, onThinking, onDone
        })

        if (fallback.ok) return
        onError?.(parseError(fallback.status, fallback.error, 'haiku'))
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
      onError?.(e.message)
    }
  }
  abortController = null
}

function parseError(status, raw, model) {
  const modelName = { sonnet: 'Sonnet', opus: 'Opus', haiku: 'Haiku' }[model] || model
  const MAP = {
    rate_limit_error: `Rate limit ${modelName} — uso Haiku`,
    overloaded_error: `${modelName} sovraccarico — uso Haiku`,
    authentication_error: 'Errore autenticazione',
    invalid_request_error: 'Richiesta non valida',
    api_error: 'Errore server',
    not_found_error: `Modello ${modelName} non trovato`,
  }

  try {
    let j = JSON.parse(raw)
    if (j.error === true && typeof j.message === 'string') {
      try { j = JSON.parse(j.message) } catch {}
    }
    const type = j.error?.type || j.type || ''
    return MAP[type] || `Errore ${status}`
  } catch {
    if (status === 429) return MAP.rate_limit_error
    if (status === 529) return MAP.overloaded_error
    if (status === 401) return MAP.authentication_error
    return `Errore ${status}`
  }
}

export async function checkHealth() {
  try {
    const res = await fetch('/health')
    return await res.json()
  } catch {
    return { status: 'offline' }
  }
}

// Esporta per debug
export async function getTokenInfo() {
  try {
    const res = await fetch('/api/claude-token')
    if (res.ok) return await res.json()
  } catch {}
  return null
}
