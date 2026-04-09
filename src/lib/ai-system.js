/**
 * URA AI System — Gestione intelligente conversazioni.
 * Auto-miglioramento, analisi qualità, suggerimenti proattivi.
 */

const AI_STATE_KEY = 'ura_ai_state'

// ─── State ───
function loadAIState() {
  try { return JSON.parse(localStorage.getItem(AI_STATE_KEY)) || getDefaultState() }
  catch { return getDefaultState() }
}

function saveAIState(state) {
  localStorage.setItem(AI_STATE_KEY, JSON.stringify(state))
}

function getDefaultState() {
  return {
    totalConversations: 0,
    totalMessages: 0,
    averageLength: 0,
    topTopics: [],
    satisfactionScore: 0.8, // 0-1
    modelPreferences: {},
    lastAnalysis: 0,
    insights: [],
    autoMemories: [],
    version: 1
  }
}

// ─── Analisi conversazione ───

export function analyzeConversation(messages) {
  if (!messages || messages.length < 2) return null

  const userMsgs = messages.filter(m => m.role === 'user')
  const aiMsgs = messages.filter(m => m.role === 'assistant')

  // Metriche base
  const avgUserLength = userMsgs.reduce((sum, m) => sum + (m.content?.length || 0), 0) / (userMsgs.length || 1)
  const avgAiLength = aiMsgs.reduce((sum, m) => sum + (m.content?.length || 0), 0) / (aiMsgs.length || 1)
  const hasErrors = aiMsgs.some(m => m.error)
  const hasArtifacts = aiMsgs.some(m => m.content?.includes('```html'))
  const hasThinking = aiMsgs.some(m => m.thinkingContent)
  const turnCount = Math.floor(messages.length / 2)

  // Stima complessit\u00e0 (euristica)
  const complexity = Math.min(1, (avgUserLength / 500 + turnCount / 10 + (hasArtifacts ? 0.3 : 0)) / 2)

  // Stima soddisfazione (euristica)
  let satisfaction = 0.7
  if (!hasErrors) satisfaction += 0.15
  if (hasArtifacts) satisfaction += 0.1
  if (turnCount >= 3) satisfaction += 0.05 // Conversazione lunga = engagement

  // Topic detection (semplice keyword matching)
  const allText = userMsgs.map(m => m.content || '').join(' ').toLowerCase()
  const topics = detectTopics(allText)

  return {
    turnCount,
    avgUserLength: Math.round(avgUserLength),
    avgAiLength: Math.round(avgAiLength),
    complexity: Math.round(complexity * 100),
    satisfaction: Math.min(1, satisfaction),
    hasErrors,
    hasArtifacts,
    hasThinking,
    topics,
    timestamp: Date.now()
  }
}

function detectTopics(text) {
  const topicKeywords = {
    'web-dev': ['sito', 'pagina', 'html', 'css', 'javascript', 'react', 'landing', 'portfolio'],
    'coding': ['codice', 'funzione', 'programma', 'script', 'debug', 'errore', 'api'],
    'design': ['design', 'ui', 'ux', 'colore', 'layout', 'responsive', 'font', 'interfaccia'],
    'data': ['dati', 'database', 'tabella', 'grafico', 'dashboard', 'analisi', 'csv'],
    'ai-ml': ['intelligenza', 'modello', 'machine learning', 'training', 'neural', 'gpt'],
    'business': ['business', 'startup', 'marketing', 'vendite', 'strategia', 'cliente'],
    'creative': ['storia', 'scrittura', 'immagine', 'gioco', 'animazione', 'musica'],
    'education': ['spiegami', 'cos\u00e8', 'come funziona', 'impara', 'tutorial', 'corso'],
  }

  const found = []
  for (const [topic, keywords] of Object.entries(topicKeywords)) {
    const matches = keywords.filter(k => text.includes(k)).length
    if (matches >= 2) found.push({ topic, score: matches })
  }

  return found.sort((a, b) => b.score - a.score).slice(0, 3).map(t => t.topic)
}

// ─── Auto-suggerimenti ───

export function generateSuggestions(analysis, memories) {
  const suggestions = []

  if (!analysis) return suggestions

  // Suggerimenti basati su complessit\u00e0
  if (analysis.complexity > 70 && !analysis.hasThinking) {
    suggestions.push({
      type: 'model',
      text: 'Questa conversazione \u00e8 complessa. Attivare il Thinking mode?',
      action: 'enable-thinking'
    })
  }

  // Suggerimenti basati su errori
  if (analysis.hasErrors) {
    suggestions.push({
      type: 'retry',
      text: 'Si sono verificati errori. Vuoi rigenerare le risposte fallite?',
      action: 'retry-errors'
    })
  }

  // Suggerimento artefatti
  if (analysis.topics.includes('web-dev') && !analysis.hasArtifacts) {
    suggestions.push({
      type: 'artifact',
      text: 'Stai lavorando su web dev. Chiedi a URA di generare codice HTML per vedere anteprime!',
      action: 'suggest-artifact'
    })
  }

  // Suggerimento memoria
  if (analysis.turnCount >= 5 && memories.length === 0) {
    suggestions.push({
      type: 'memory',
      text: 'Conversazione lunga! Salva delle note nella Memoria per ricordare il contesto.',
      action: 'suggest-memory'
    })
  }

  return suggestions
}

// ─── Sistema prompt intelligente ───

export function buildSmartSystemPrompt(basePrompt, memories, analysis, userTier) {
  let prompt = basePrompt

  // Aggiungi contesto tier
  if (userTier === 'free') {
    prompt += '\n\nNOTA: L\'utente \u00e8 nel piano Free. Fornisci risposte concise ma utili per invogliare l\'upgrade.'
  }

  // Aggiungi contesto da analisi precedenti
  if (analysis?.topics?.length > 0) {
    const topicNames = {
      'web-dev': 'sviluppo web',
      'coding': 'programmazione',
      'design': 'design',
      'data': 'analisi dati',
      'ai-ml': 'AI/ML',
      'business': 'business',
      'creative': 'creazione contenuti',
      'education': 'apprendimento'
    }
    const topicStr = analysis.topics.map(t => topicNames[t] || t).join(', ')
    prompt += `\n\nCONTESTO CONVERSAZIONE: L'utente sta lavorando su: ${topicStr}. Adatta le risposte a questo contesto.`
  }

  return prompt
}

// ─── Auto-memoria da conversazione ───

export function extractAutoMemories(messages) {
  const memories = []
  const userMsgs = messages.filter(m => m.role === 'user')

  for (const msg of userMsgs) {
    const text = (msg.content || '').toLowerCase()

    // Rileva preferenze esplicite
    if (text.includes('mi chiamo ') || text.includes('il mio nome')) {
      const nameMatch = msg.content.match(/(?:mi chiamo|il mio nome \u00e8|sono)\s+([A-Z][a-z]+)/i)
      if (nameMatch) {
        memories.push({
          type: 'fact',
          content: `L'utente si chiama ${nameMatch[1]}`,
          source: 'auto',
          confidence: 0.9
        })
      }
    }

    // Rileva lavoro/ruolo
    if (text.includes('lavoro come') || text.includes('sono un') || text.includes('faccio il')) {
      const roleMatch = msg.content.match(/(?:lavoro come|sono un[oa]?|faccio il|faccio la)\s+(.{3,30}?)(?:\.|,|!|\?|$)/i)
      if (roleMatch) {
        memories.push({
          type: 'fact',
          content: `L'utente lavora come ${roleMatch[1].trim()}`,
          source: 'auto',
          confidence: 0.8
        })
      }
    }

    // Rileva preferenze di stile
    if (text.includes('preferisco') || text.includes('mi piace') || text.includes('voglio che')) {
      memories.push({
        type: 'preference',
        content: msg.content.slice(0, 200),
        source: 'auto',
        confidence: 0.6
      })
    }
  }

  return memories
}

// ─── Stats globali ───

export function updateGlobalStats(conversationAnalysis) {
  const state = loadAIState()

  state.totalConversations++
  state.totalMessages += conversationAnalysis.turnCount * 2

  // Aggiorna topic preferences
  for (const topic of conversationAnalysis.topics) {
    state.topTopics.push(topic)
  }
  // Mantieni solo gli ultimi 50 topic
  if (state.topTopics.length > 50) {
    state.topTopics = state.topTopics.slice(-50)
  }

  // Running average satisfaction
  state.satisfactionScore = state.satisfactionScore * 0.9 + conversationAnalysis.satisfaction * 0.1

  state.lastAnalysis = Date.now()
  saveAIState(state)

  return state
}

export function getGlobalStats() {
  return loadAIState()
}

// ─── Follow-up suggestions ───

export function generateFollowups(aiContent, userContent) {
  if (!aiContent || aiContent.length < 100) return []

  const followups = []
  const lower = aiContent.toLowerCase()
  const userLower = (userContent || '').toLowerCase()

  // Pattern-based follow-ups
  if (lower.includes('```html') || lower.includes('```css')) {
    followups.push('Migliora il design')
    followups.push('Aggiungi animazioni')
    followups.push('Rendilo responsive')
  } else if (lower.includes('```') && (lower.includes('function') || lower.includes('const ') || lower.includes('class '))) {
    followups.push('Aggiungi test')
    followups.push('Ottimizza le performance')
    followups.push('Spiega il codice')
  } else if (lower.includes('ecco') || lower.includes('ho creato')) {
    followups.push('Modifica qualcosa')
    followups.push('Aggiungi altre feature')
  }

  // Generic follow-ups basati su lunghezza
  if (aiContent.length > 500 && followups.length === 0) {
    followups.push('Approfondisci')
    followups.push('Riassumi')
  }

  // Limita a 3
  return followups.slice(0, 3)
}

// ─── Smart model recommendation ───

export function recommendModel(analysis, currentModel) {
  if (!analysis) return currentModel

  // Conversazione semplice → Haiku
  if (analysis.complexity < 30 && analysis.turnCount < 3) return 'haiku'

  // Conversazione media → Sonnet
  if (analysis.complexity < 60) return 'sonnet'

  // Conversazione complessa → Opus
  return 'opus'
}
