/**
 * URA Server Auth — HMAC-signed tokens + server-side enforcement.
 *
 * Vulnerabilità risolte:
 * - Tier/usage in localStorage modificabili → ora il server è l'autorità
 * - upgradeTier() callable da console → richiede token firmato server
 * - Proxy senza auth → ogni request richiede token valido
 * - Session forgeable → HMAC-SHA256 con secret server-side
 */

import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import os from 'os'

// ─── Server Secret (generato una volta, persistito) ───

const URA_DIR = path.join(os.homedir(), '.ura')
const SECRET_FILE = path.join(URA_DIR, 'server.key')
const USERS_FILE = path.join(URA_DIR, 'users.json')

function getServerSecret() {
  try {
    fs.mkdirSync(URA_DIR, { recursive: true })
    if (fs.existsSync(SECRET_FILE)) {
      const secret = fs.readFileSync(SECRET_FILE, 'utf8').trim()
      if (secret.length >= 32) return secret
    }
  } catch {}
  const secret = crypto.randomBytes(48).toString('hex')
  try { fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 }) } catch {}
  return secret
}

const SERVER_SECRET = getServerSecret()

// ─── Token Signing (HMAC-SHA256) ───

export function signToken(payload) {
  const data = JSON.stringify(payload)
  const dataB64 = Buffer.from(data).toString('base64url')
  const sig = crypto.createHmac('sha256', SERVER_SECRET).update(dataB64).digest('hex')
  return dataB64 + '.' + sig
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const dotIdx = token.indexOf('.')
  if (dotIdx === -1) return null

  const dataB64 = token.slice(0, dotIdx)
  const sig = token.slice(dotIdx + 1)

  const expectedSig = crypto.createHmac('sha256', SERVER_SECRET).update(dataB64).digest('hex')

  // Timing-safe comparison (use utf8 buffers — hex decode can change length with invalid chars)
  if (sig.length !== expectedSig.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expectedSig, 'utf8'))) return null

  try {
    const payload = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8'))
    if (!payload.userId || !payload.tier) return null
    if (payload.expiresAt && payload.expiresAt < Date.now()) return null
    return payload
  } catch { return null }
}

// ─── Tier Definitions (server-side authority) ───

export const TIER_LIMITS = {
  free: {
    messagesPerDay: 20,
    models: ['haiku', 'haiku-3', 'claude-haiku-4-5-20251001', 'claude-3-haiku-20240307'],
    maxTokens: 4096,
    thinking: false,
    webSearch: false,
  },
  pro: {
    messagesPerDay: 500,
    models: [
      'haiku', 'haiku-3', 'sonnet', 'opus', 'opus-4.5', 'sonnet-4.5',
      'claude-haiku-4-5-20251001', 'claude-3-haiku-20240307',
      'claude-sonnet-4-6', 'claude-sonnet-4-5-20250929', 'claude-sonnet-4-20250514',
      'claude-opus-4-6', 'claude-opus-4-5-20251101', 'claude-opus-4-20250514',
    ],
    maxTokens: 16384,
    thinking: true,
    webSearch: true,
  },
  enterprise: {
    messagesPerDay: -1,
    models: [
      'haiku', 'haiku-3', 'sonnet', 'opus', 'opus-4.5', 'sonnet-4.5', 'opus-4', 'sonnet-4',
      'claude-haiku-4-5-20251001', 'claude-3-haiku-20240307',
      'claude-sonnet-4-6', 'claude-sonnet-4-5-20250929', 'claude-sonnet-4-20250514',
      'claude-opus-4-6', 'claude-opus-4-5-20251101', 'claude-opus-4-20250514',
    ],
    maxTokens: 32000,
    thinking: true,
    webSearch: true,
  }
}

// ─── Server-side User Storage ───

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'))
    }
  } catch {}
  return []
}

function saveUsers(users) {
  try {
    fs.mkdirSync(URA_DIR, { recursive: true })
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), { mode: 0o600 })
  } catch (e) {
    console.error('Error saving users:', e.message)
  }
}

function hashPin(pin, salt) {
  return crypto.pbkdf2Sync(pin, salt, 10000, 32, 'sha256').toString('hex')
}

// ─── Server-side Usage Tracking (in-memory + periodic flush) ───

const usageMap = new Map() // userId -> { messages, resetAt }

function getUsage(userId) {
  let usage = usageMap.get(userId)
  if (!usage || usage.resetAt < Date.now()) {
    usage = { messages: 0, resetAt: Date.now() + 86400000 }
    usageMap.set(userId, usage)
  }
  return usage
}

// ─── Auth Actions ───

export function serverRegister({ username, pin, displayName }) {
  if (!username || typeof username !== 'string' || username.length < 3 || username.length > 30) {
    return { ok: false, error: 'Username: 3-30 caratteri' }
  }
  if (!pin || typeof pin !== 'string' || pin.length < 4 || pin.length > 20) {
    return { ok: false, error: 'PIN: 4-20 cifre' }
  }
  if (!/^\d+$/.test(pin)) {
    return { ok: false, error: 'Il PIN deve essere numerico' }
  }
  // Sanitize username
  const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_.-]/g, '')
  if (cleanUsername.length < 3) {
    return { ok: false, error: 'Username: solo lettere, numeri, . - _' }
  }

  const users = loadUsers()
  if (users.find(u => u.username === cleanUsername)) {
    return { ok: false, error: 'Username già in uso' }
  }

  const salt = crypto.randomBytes(16).toString('hex')
  const user = {
    id: crypto.randomUUID(),
    username: cleanUsername,
    displayName: (displayName || username).slice(0, 50),
    pinHash: hashPin(pin, salt),
    pinSalt: salt,
    tier: 'free',
    created: Date.now(),
  }

  users.push(user)
  saveUsers(users)

  const token = signToken({
    userId: user.id,
    username: user.username,
    tier: user.tier,
    expiresAt: Date.now() + 30 * 86400000, // 30 giorni
  })

  return {
    ok: true,
    token,
    user: { id: user.id, username: user.username, displayName: user.displayName, tier: user.tier }
  }
}

export function serverLogin({ username, pin }) {
  if (!username || !pin) return { ok: false, error: 'Inserisci username e PIN' }

  const cleanUsername = (typeof username === 'string' ? username : '').toLowerCase().replace(/[^a-z0-9_.-]/g, '')
  const users = loadUsers()
  const user = users.find(u => u.username === cleanUsername)
  if (!user) return { ok: false, error: 'Utente non trovato' }

  const hash = hashPin(pin, user.pinSalt)
  // Timing-safe comparison
  if (hash.length !== user.pinHash.length ||
      !crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.pinHash))) {
    return { ok: false, error: 'PIN errato' }
  }

  const token = signToken({
    userId: user.id,
    username: user.username,
    tier: user.tier,
    expiresAt: Date.now() + 30 * 86400000,
  })

  return {
    ok: true,
    token,
    user: { id: user.id, username: user.username, displayName: user.displayName, tier: user.tier }
  }
}

// ─── Enforcement (chiamato dal proxy su ogni /v1/messages) ───

export function enforceRequest(token, requestBody) {
  const session = verifyToken(token)
  if (!session) {
    return { allowed: false, status: 401, error: 'Token non valido o scaduto' }
  }

  const limits = TIER_LIMITS[session.tier] || TIER_LIMITS.free
  const model = requestBody.model || ''

  // 1. Model gating
  if (!limits.models.includes(model)) {
    return {
      allowed: false, status: 403,
      error: `Modello ${model} non disponibile nel piano ${session.tier}. Effettua l'upgrade.`
    }
  }

  // 2. Max tokens cap
  if (requestBody.max_tokens > limits.maxTokens) {
    requestBody.max_tokens = limits.maxTokens
  }

  // 3. Feature gating — thinking
  if (requestBody.thinking && !limits.thinking) {
    delete requestBody.thinking
  }

  // 4. Feature gating — web search
  if (requestBody.webSearch && !limits.webSearch) {
    delete requestBody.webSearch
    if (requestBody.tools) {
      requestBody.tools = requestBody.tools.filter(t => t.type !== 'web_search_20250305')
      if (requestBody.tools.length === 0) delete requestBody.tools
    }
  }

  // 5. Usage limits
  const usage = getUsage(session.userId)
  if (limits.messagesPerDay !== -1 && usage.messages >= limits.messagesPerDay) {
    return {
      allowed: false, status: 429,
      error: `Limite giornaliero raggiunto (${limits.messagesPerDay} messaggi). Effettua l'upgrade.`
    }
  }

  // Increment usage
  usage.messages++
  usageMap.set(session.userId, usage)

  return {
    allowed: true,
    session,
    usage: { messages: usage.messages, limit: limits.messagesPerDay, resetAt: usage.resetAt }
  }
}

// ─── Token refresh (re-issue con tier aggiornato dal server) ───

export function refreshToken(oldToken) {
  const session = verifyToken(oldToken)
  if (!session) return null

  // Leggi tier reale dal file users
  const users = loadUsers()
  const user = users.find(u => u.id === session.userId)
  if (!user) return null

  return signToken({
    userId: user.id,
    username: user.username,
    tier: user.tier,
    expiresAt: Date.now() + 30 * 86400000,
  })
}

// ─── Upgrade (in produzione: verificare pagamento prima) ───

export function serverUpgrade(token, tierId) {
  const session = verifyToken(token)
  if (!session) return { ok: false, error: 'Non autenticato' }
  if (!TIER_LIMITS[tierId]) return { ok: false, error: 'Piano non valido' }

  // In produzione qui si verifica il pagamento Stripe/Gumroad
  // Per ora: upgrade diretto (da sostituire con webhook pagamento)
  const users = loadUsers()
  const idx = users.findIndex(u => u.id === session.userId)
  if (idx === -1) return { ok: false, error: 'Utente non trovato' }

  users[idx].tier = tierId
  users[idx].upgradedAt = Date.now()
  saveUsers(users)

  const newToken = signToken({
    userId: users[idx].id,
    username: users[idx].username,
    tier: tierId,
    expiresAt: Date.now() + 30 * 86400000,
  })

  return {
    ok: true,
    token: newToken,
    user: { id: users[idx].id, username: users[idx].username, displayName: users[idx].displayName, tier: tierId }
  }
}

// ─── Usage query ───

export function getUsageInfo(token) {
  const session = verifyToken(token)
  if (!session) return null

  const usage = getUsage(session.userId)
  const limits = TIER_LIMITS[session.tier] || TIER_LIMITS.free

  return {
    messages: usage.messages,
    limit: limits.messagesPerDay,
    resetAt: usage.resetAt,
    tier: session.tier,
  }
}
