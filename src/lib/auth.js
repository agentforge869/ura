/**
 * URA Auth — Client-side con enforcement server-side.
 *
 * Il server firma i token con HMAC-SHA256. Il client li conserva
 * e li invia con ogni richiesta. LocalStorage è solo cache per la UI.
 * Ogni modifica a tier/usage viene ignorata senza token valido.
 */

const SESSION_KEY = 'ura_session'
const TOKEN_KEY = 'ura_auth_token'

// API base — dev usa proxy Vite, prod usa server diretto
const AUTH_API = import.meta.env.PROD ? '' : ''

// ─── Token management ───

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY)
}

function setAuthToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// ─── Session (cache locale, il server è l'autorità) ───

export function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY))
    if (session && session.expiresAt > Date.now()) return session
    localStorage.removeItem(SESSION_KEY)
    return null
  } catch { return null }
}

function setSession(data) {
  const session = {
    userId: data.id || data.userId,
    username: data.username,
    displayName: data.displayName || data.username,
    avatar: (data.username || 'U')[0].toUpperCase(),
    tier: data.tier || 'free',
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
  clearAuthToken()
}

// ─── Auth API calls ───

async function authFetch(endpoint, options = {}) {
  const token = getAuthToken()
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${AUTH_API}${endpoint}`, { ...options, headers })
  return res.json()
}

export async function register({ username, pin, displayName }) {
  if (!username || username.length < 3) return { ok: false, error: 'Username minimo 3 caratteri' }
  if (!pin || pin.length < 4) return { ok: false, error: 'PIN minimo 4 cifre' }
  if (!/^\d+$/.test(pin)) return { ok: false, error: 'Il PIN deve essere numerico' }

  try {
    const result = await authFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, pin, displayName })
    })

    if (result.ok) {
      setAuthToken(result.token)
      const session = setSession(result.user)
      return { ok: true, session, user: result.user }
    }
    return result
  } catch (e) {
    return { ok: false, error: 'Errore di connessione al server' }
  }
}

export async function login({ username, pin }) {
  if (!username || !pin) return { ok: false, error: 'Inserisci username e PIN' }

  try {
    const result = await authFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, pin })
    })

    if (result.ok) {
      setAuthToken(result.token)
      const session = setSession(result.user)
      return { ok: true, session, user: result.user }
    }
    return result
  } catch (e) {
    return { ok: false, error: 'Errore di connessione al server' }
  }
}

export function logout() {
  clearSession()
}

// ─── User info (from cached session) ───

export function getCurrentUser() {
  const session = getSession()
  if (!session) return null
  return {
    id: session.userId,
    username: session.username,
    displayName: session.displayName,
    avatar: session.avatar,
    tier: session.tier,
    usage: session.usage || { messages: 0, messagesResetAt: Date.now() + 86400000 },
  }
}

// Sync usage from server response headers
export function syncUsageFromHeaders(headers) {
  const messages = headers.get('X-Usage-Messages')
  const limit = headers.get('X-Usage-Limit')
  if (messages !== null) {
    const session = getSession()
    if (session) {
      session.usage = {
        messages: parseInt(messages, 10) || 0,
        limit: parseInt(limit, 10) || -1,
        messagesResetAt: Date.now() + 86400000,
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    }
  }
}

// Verify session with server (call periodically or on app start)
export async function verifySession() {
  const token = getAuthToken()
  if (!token) return null

  try {
    const result = await authFetch('/api/auth/verify', { method: 'GET' })
    if (result.ok) {
      // Update local cache with server truth
      const session = getSession()
      if (session && result.session) {
        session.tier = result.session.tier
        if (result.usage) {
          session.usage = {
            messages: result.usage.messages,
            limit: result.usage.limit,
            messagesResetAt: result.usage.resetAt,
          }
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      }
      return result.session
    } else {
      // Token invalid — force re-login
      clearSession()
      return null
    }
  } catch {
    // Server unreachable — keep cached session
    return getSession()
  }
}

// ─── Subscription Tiers (client-side definitions for UI) ───

export const TIERS = {
  free: {
    name: 'Free',
    price: 0,
    priceLabel: 'Gratis',
    icon: '\u{1f31f}',
    color: '#71717a',
    features: [
      '20 messaggi/giorno',
      'Modello Haiku (veloce)',
      'Artefatti HTML',
      '1 progetto',
      'Temi base'
    ],
    limits: {
      messagesPerDay: 20,
      models: ['haiku', 'haiku-3'],
      maxTokens: 4096,
      thinking: false,
      webSearch: false,
      projects: 1,
      memory: 5,
      artifacts: true,
      export: false,
      customThemes: false,
      voiceInput: false,
      fileUpload: false,
    }
  },
  pro: {
    name: 'Pro',
    price: 9.99,
    priceLabel: '\u20ac9.99/mese',
    icon: '\u26a1',
    color: '#3b82f6',
    badge: 'Popolare',
    features: [
      '500 messaggi/giorno',
      'Tutti i modelli (Opus, Sonnet, Haiku)',
      'Thinking mode avanzato',
      'Ricerca web',
      'Upload immagini',
      'Progetti illimitati',
      'Memoria AI illimitata',
      'Tutti i temi',
      'Esportazione chat',
      'Input vocale'
    ],
    limits: {
      messagesPerDay: 500,
      models: ['haiku', 'haiku-3', 'sonnet', 'opus', 'opus-4.5', 'sonnet-4.5'],
      maxTokens: 16384,
      thinking: true,
      webSearch: true,
      projects: -1,
      memory: -1,
      artifacts: true,
      export: true,
      customThemes: true,
      voiceInput: true,
      fileUpload: true,
    }
  },
  enterprise: {
    name: 'Enterprise',
    price: 29.99,
    priceLabel: '\u20ac29.99/mese',
    icon: '\u{1f52e}',
    color: '#7c3aed',
    features: [
      'Messaggi illimitati',
      'Tutti i modelli + priorit\u00e0',
      'Thinking budget massimo',
      'API key dedicata',
      'Team workspace',
      'Supporto prioritario',
      'Custom system prompt',
      'Analytics avanzati',
      'White-label opzionale'
    ],
    limits: {
      messagesPerDay: -1,
      models: ['haiku', 'haiku-3', 'sonnet', 'opus', 'opus-4.5', 'sonnet-4.5', 'opus-4', 'sonnet-4'],
      maxTokens: 32000,
      thinking: true,
      webSearch: true,
      projects: -1,
      memory: -1,
      artifacts: true,
      export: true,
      customThemes: true,
      voiceInput: true,
      fileUpload: true,
    }
  }
}

export const TIER_LIMITS = {
  free: TIERS.free.limits,
  pro: TIERS.pro.limits,
  enterprise: TIERS.enterprise.limits,
}

// ─── Client-side checks (for UI responsiveness — server enforces the real limits) ───

export function checkUsageLimit(user) {
  if (!user) return { allowed: false, reason: 'Non autenticato' }

  const limits = TIER_LIMITS[user.tier] || TIER_LIMITS.free
  if (limits.messagesPerDay === -1) return { allowed: true }

  const currentMessages = user.usage?.messages || 0
  if (currentMessages >= limits.messagesPerDay) {
    return {
      allowed: false,
      reason: `Limite giornaliero raggiunto (${limits.messagesPerDay} messaggi). Passa a ${user.tier === 'free' ? 'Pro' : 'Enterprise'} per pi\u00f9.`,
      remaining: 0
    }
  }

  return {
    allowed: true,
    remaining: limits.messagesPerDay - currentMessages,
    total: limits.messagesPerDay
  }
}

export function incrementUsage() {
  // Client-side increment per UI reattiva. Il server traccia il vero conteggio.
  const session = getSession()
  if (!session) return
  if (!session.usage) session.usage = { messages: 0 }
  session.usage.messages = (session.usage.messages || 0) + 1
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function canUseModel(user, modelId) {
  if (!user) return false
  const limits = TIER_LIMITS[user.tier] || TIER_LIMITS.free
  return limits.models.includes(modelId)
}

export function canUseFeature(user, feature) {
  if (!user) return false
  const limits = TIER_LIMITS[user.tier] || TIER_LIMITS.free
  return !!limits[feature]
}

// ─── Upgrade (chiama il server — in produzione: Stripe checkout prima) ───

export async function upgradeTier(tierId) {
  const token = getAuthToken()
  if (!token) return { ok: false, error: 'Non autenticato' }
  if (!TIERS[tierId]) return { ok: false, error: 'Piano non valido' }

  try {
    const result = await authFetch('/api/auth/upgrade', {
      method: 'POST',
      body: JSON.stringify({ tier: tierId })
    })

    if (result.ok) {
      // Update local cache with new token and tier
      setAuthToken(result.token)
      const session = setSession(result.user)
      return { ok: true, user: { ...result.user, usage: session.usage }, tier: TIERS[tierId] }
    }
    return result
  } catch (e) {
    return { ok: false, error: 'Errore di connessione al server' }
  }
}

// ─── Legacy compatibility ───

export function updateUser(updates) {
  // Only allow safe fields — tier changes MUST go through upgradeTier()
  const session = getSession()
  if (!session) return null

  const safeFields = ['displayName', 'avatar', 'preferences']
  for (const key of Object.keys(updates)) {
    if (safeFields.includes(key)) {
      session[key] = updates[key]
    }
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return getCurrentUser()
}
