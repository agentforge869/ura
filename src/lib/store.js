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

// ─── Projects ───

const PROJECTS_KEY = 'ura_projects'

export function loadProjects() {
  try { return JSON.parse(localStorage.getItem(PROJECTS_KEY)) || [] }
  catch { return [] }
}

export function saveProjects(projects) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
}

export function createProject(data = {}) {
  return {
    id: genId(),
    name: data.name || 'Nuovo progetto',
    description: data.description || '',
    icon: data.icon || '📁',
    color: data.color || '#3b82f6',
    systemPrompt: data.systemPrompt || '',
    model: data.model || 'haiku',
    thinking: data.thinking || false,
    thinkingBudget: data.thinkingBudget || 10000,
    webSearch: data.webSearch || false,
    documents: data.documents || [],
    linkedChats: data.linkedChats || [],
    created: Date.now(),
    updated: Date.now()
  }
}

// ─── Memory System ───

const MEMORY_KEY = 'ura_memory'

export function loadMemory() {
  try { return JSON.parse(localStorage.getItem(MEMORY_KEY)) || [] }
  catch { return [] }
}

export function saveMemory(memories) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(memories))
}

export function createMemory(data) {
  return {
    id: genId(),
    type: data.type || 'fact', // fact, preference, context, instruction
    content: data.content || '',
    source: data.source || 'manual', // manual, auto, conversation
    conversationId: data.conversationId || null,
    created: Date.now(),
    updated: Date.now(),
    active: true
  }
}

// Tipi di memoria
export const MEMORY_TYPES = {
  fact: { label: 'Fatto', icon: '📋', desc: 'Informazioni su di te o il tuo lavoro' },
  preference: { label: 'Preferenza', icon: '⚙️', desc: 'Come vuoi che Ura risponda' },
  context: { label: 'Contesto', icon: '🎯', desc: 'Progetti o obiettivi attuali' },
  instruction: { label: 'Istruzione', icon: '📝', desc: 'Regole specifiche da seguire' }
}

// ─── Knowledge Base (File per progetti) ───

const KNOWLEDGE_KEY = 'ura_knowledge'

export function loadKnowledge() {
  try { return JSON.parse(localStorage.getItem(KNOWLEDGE_KEY)) || {} }
  catch { return {} }
}

export function saveKnowledge(knowledge) {
  localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify(knowledge))
}

export function addKnowledgeFile(projectId, file) {
  const knowledge = loadKnowledge()
  if (!knowledge[projectId]) knowledge[projectId] = []
  knowledge[projectId].push({
    id: genId(),
    name: file.name,
    type: file.type,
    size: file.size,
    content: file.content, // Base64 o testo
    preview: file.preview || null,
    created: Date.now()
  })
  saveKnowledge(knowledge)
  return knowledge[projectId]
}

export function removeKnowledgeFile(projectId, fileId) {
  const knowledge = loadKnowledge()
  if (knowledge[projectId]) {
    knowledge[projectId] = knowledge[projectId].filter(f => f.id !== fileId)
    saveKnowledge(knowledge)
  }
  return knowledge[projectId] || []
}

export function getProjectKnowledge(projectId) {
  const knowledge = loadKnowledge()
  return knowledge[projectId] || []
}

// ─── Notes System ───

const NOTES_KEY = 'ura_notes'

export function loadNotes() {
  try { return JSON.parse(localStorage.getItem(NOTES_KEY)) || [] }
  catch { return [] }
}

export function saveNotes(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
}

export function createNote(data = {}) {
  return {
    id: genId(),
    title: data.title || '',
    content: data.content || '',
    color: data.color || 'yellow',
    conversationId: data.conversationId || null, // null = globale
    messageId: data.messageId || null, // collegata a un messaggio
    pinned: false,
    created: Date.now(),
    updated: Date.now()
  }
}

export const NOTE_COLORS = {
  yellow: { bg: '#fef3c720', border: '#fbbf24', dot: '#fbbf24' },
  blue: { bg: '#3b82f620', border: '#3b82f6', dot: '#3b82f6' },
  green: { bg: '#22c55e20', border: '#22c55e', dot: '#22c55e' },
  pink: { bg: '#ec489920', border: '#ec4899', dot: '#ec4899' },
  purple: { bg: '#a855f720', border: '#a855f7', dot: '#a855f7' },
}

// ─── Wall Items (elementi pinnati nei muri laterali) ───

const WALL_ITEMS_KEY = 'ura_wall_items'

export const WALL_ITEM_TYPES = {
  bookmark: { icon: '🔖', label: 'Segnalibro' },
  note: { icon: '📝', label: 'Nota' },
  preview: { icon: '🖼️', label: 'Anteprima' },
  app: { icon: '📱', label: 'App' },
  site: { icon: '🌐', label: 'Sito' },
}

export function loadWallItems() {
  try { return JSON.parse(localStorage.getItem(WALL_ITEMS_KEY)) || { left: [], right: [] } }
  catch { return { left: [], right: [] } }
}

export function saveWallItems(items) {
  localStorage.setItem(WALL_ITEMS_KEY, JSON.stringify(items))
}

export function createWallItem(data) {
  return {
    id: genId(),
    type: data.type || 'bookmark', // bookmark, note, preview, app, site
    refId: data.refId || null, // ID dell'elemento originale
    conversationId: data.conversationId || null,
    title: data.title || '',
    icon: data.icon || null,
    color: data.color || null,
    position: data.position || 0, // posizione Y nel muro
    data: data.data || {}, // dati extra specifici per tipo
    created: Date.now()
  }
}

// ─── Export / Import ───

export function exportData() {
  return JSON.stringify({
    conversations: loadConversations(),
    settings: loadSettings(),
    projects: loadProjects(),
    memory: loadMemory(),
    knowledge: loadKnowledge(),
    notes: loadNotes(),
    wallItems: loadWallItems(),
    exported: new Date().toISOString(),
  }, null, 2)
}

export function clearAllData() {
  localStorage.removeItem(CONV_KEY)
  localStorage.removeItem(SETTINGS_KEY)
  localStorage.removeItem(PROJECTS_KEY)
  localStorage.removeItem(MEMORY_KEY)
  localStorage.removeItem(KNOWLEDGE_KEY)
  localStorage.removeItem(NOTES_KEY)
  localStorage.removeItem(WALL_ITEMS_KEY)
  localStorage.removeItem(BOOKMARKS_KEY)
  localStorage.removeItem('ura_users')
  localStorage.removeItem('ura_session')
  localStorage.removeItem('ura_ai_state')
  localStorage.removeItem('ura_ui_mode')
  localStorage.removeItem('ura_onboarding_done')
}
