/**
 * URA Store — Stato completo.
 * Conversazioni, settings, persistence.
 */

const CONV_KEY = 'ura_conversations'
const SETTINGS_KEY = 'ura_settings'
const BOOKMARKS_KEY = 'ura_bookmarks'

// ─── Bookmarks ───

export const BOOKMARK_COLORS = {
  blue: { bg: '#3b82f620', line: '#3b82f6', dot: '#3b82f6' },
  green: { bg: '#22c55e20', line: '#22c55e', dot: '#22c55e' },
  yellow: { bg: '#eab30820', line: '#eab308', dot: '#eab308' },
  purple: { bg: '#a855f720', line: '#a855f7', dot: '#a855f7' },
  red: { bg: '#ef444420', line: '#ef4444', dot: '#ef4444' },
}

export function loadBookmarks() {
  try { return JSON.parse(localStorage.getItem(BOOKMARKS_KEY)) || [] }
  catch { return [] }
}

export function saveBookmarks(bookmarks) {
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks))
}

export function createBookmark({ messageId, conversationId, text, note, color, label, isFullMessage }) {
  return {
    id: genId(),
    messageId,
    conversationId,
    text: text || '', // Salva tutto il testo
    note: note || '',
    label: label || '', // Etichetta corta (1-6 caratteri)
    color: color || 'blue',
    isFullMessage: !!isFullMessage,
    createdAt: Date.now(),
  }
}

export function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

// ─── Conversations ───

export function loadConversations() {
  try { return JSON.parse(localStorage.getItem(CONV_KEY)) || [] }
  catch { return [] }
}

export function saveConversations(convs) {
  localStorage.setItem(CONV_KEY, JSON.stringify(convs))
}

export function createConversation(model, thinking = false, webSearch = false) {
  return {
    id: genId(),
    title: 'Nuova chat',
    messages: [],
    model: model || 'haiku',
    thinking: thinking || false,
    webSearch: webSearch || false,
    created: Date.now(),
    updated: Date.now(),
  }
}

export function extractTitle(text) {
  // Rimuovi code blocks prima di estrarre il titolo
  let clean = text.replace(/```[\s\S]*?```/g, '').trim()
  // Se dopo aver rimosso il code block non c'è testo, usa il messaggio utente
  if (!clean) clean = 'Chat'
  clean = clean.replace(/[#*`_\[\]>]/g, '').replace(/\n+/g, ' ').trim()
  const words = clean.split(/\s+/).filter(Boolean).slice(0, 6).join(' ')
  return words.length > 50 ? words.slice(0, 50) + '...' : words || 'Chat'
}

// ─── Settings ───

const DEFAULT_SETTINGS = {
  theme: 'dark',
  model: 'haiku',
  thinking: false,
  webSearch: false,
  thinkingBudget: 10000,
  maxTokens: 16384,
  systemPrompt: '',
  userName: '',
  userInitial: 'U',
  avatarSize: 'normal', // normal, large
}

export function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') } }
  catch { return { ...DEFAULT_SETTINGS } }
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

// ─── Artifacts ───

export function extractArtifacts(text) {
  const artifacts = []
  const regex = /```(?:html?)[ \t]*\r?\n([\s\S]*?)```/gi
  let match
  while ((match = regex.exec(text)) !== null) {
    const code = match[1].trim()
    if (code.length > 80 && code.includes('<') && code.includes('>')) {
      artifacts.push({ id: genId(), type: 'html', code, offset: match.index, length: match[0].length })
    }
  }
  return artifacts
}

// ─── Date grouping ───

export function groupConversations(convs) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterday = today - 86400000
  const week = today - 7 * 86400000

  const groups = { today: [], yesterday: [], week: [], older: [] }
  for (const c of convs) {
    const t = c.updated || c.created
    if (t >= today) groups.today.push(c)
    else if (t >= yesterday) groups.yesterday.push(c)
    else if (t >= week) groups.week.push(c)
    else groups.older.push(c)
  }
  return groups
}

// ─── Export / Import ───

export function exportData() {
  return JSON.stringify({
    conversations: loadConversations(),
    settings: loadSettings(),
    exported: new Date().toISOString(),
  }, null, 2)
}

export function clearAllData() {
  localStorage.removeItem(CONV_KEY)
  localStorage.removeItem(SETTINGS_KEY)
}
