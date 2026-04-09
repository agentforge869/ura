import { useState, useEffect, useRef, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import Message from './components/Message'
import ChatInput from './components/ChatInput'
import Settings from './components/Settings'
import FloatingWindow from './components/FloatingWindow'
import StatusBar from './components/StatusBar'
import BookmarkPanel from './components/BookmarkPanel'
import BookmarkStrip from './components/BookmarkStrip'
import BottomBar from './components/BottomBar'
import Onboarding from './components/Onboarding'
import ProjectsPanel from './components/ProjectsPanel'
import MemoryPanel from './components/MemoryPanel'
import NotePanel from './components/NotePanel'
import WallDropZone from './components/WallDropZone'
import ThemePanel from './components/ThemePanel'
import AuthScreen from './components/AuthScreen'
import UpgradeModal from './components/UpgradeModal'
import ParticleBackground from './components/ParticleBackground'
import { streamChat, stopGeneration } from './lib/api'
import {
  loadConversations, saveConversations, loadSettings, saveSettings,
  createConversation, extractTitle, genId,
  loadBookmarks, saveBookmarks, createBookmark, extractArtifacts,
  loadMemory, saveMemory, createMemory,
  loadNotes, saveNotes, createNote,
  loadWallItems, saveWallItems, createWallItem
} from './lib/store'
import {
  getSession, getCurrentUser, checkUsageLimit, incrementUsage,
  canUseModel, canUseFeature, logout, verifySession, TIERS, TIER_LIMITS
} from './lib/auth'
import {
  analyzeConversation, generateSuggestions, buildSmartSystemPrompt,
  extractAutoMemories, updateGlobalStats, generateFollowups
} from './lib/ai-system'

const SUGGESTIONS_SIMPLE = [
  { title: 'Chiedimi qualsiasi cosa', desc: 'Domande, consigli, curiosità', icon: '💬' },
  { title: 'Analizza una foto', desc: 'Invia un\'immagine e la analizzo', icon: '📸' },
  { title: 'Scrivi per me', desc: 'Email, testi, messaggi, traduzioni', icon: '✍️' },
  { title: 'Organizza la giornata', desc: 'Pianificazione, to-do, promemoria', icon: '📋' },
]

const SUGGESTIONS_PRO = [
  { title: 'Crea un\'app', desc: 'Web app, siti, dashboard, giochi', icon: '🚀' },
  { title: 'Analizza dati', desc: 'Grafici, tabelle, report interattivi', icon: '📊' },
  { title: 'Scrivi codice', desc: 'Script, automazione, API', icon: '💻' },
  { title: 'Progetta UI', desc: 'Interfacce, componenti, layout', icon: '🎨' },
]

// Limiti thinking budget per modello
const THINKING_LIMITS = {
  'opus': 128000,
  'opus-4.5': 128000,
  'sonnet': 64000,
  'haiku': 32000,
  'haiku-3': 16000
}

// Limiti max tokens risposta per modello
const OUTPUT_LIMITS = {
  'opus': 32000,
  'opus-4.5': 16000,
  'sonnet': 16000,
  'haiku': 8192,
  'haiku-3': 4096
}

// Info modelli dettagliate per UI
const MODEL_INFO = {
  'opus': {
    name: 'Opus 4.6',
    desc: 'Massima qualità e ragionamento avanzato',
    tier: 'flagship',
    badge: 'Nuovo',
    icon: '🔮',
    speed: 'Lento',
    quality: '★★★★★',
    price: '$$$'
  },
  'opus-4.5': {
    name: 'Opus 4.5',
    desc: 'Alta qualità, molto stabile',
    tier: 'flagship',
    icon: '🔮',
    speed: 'Lento',
    quality: '★★★★☆',
    price: '$$$'
  },
  'sonnet': {
    name: 'Sonnet 4.6',
    desc: 'Bilanciato tra qualità e velocità',
    tier: 'balanced',
    badge: 'Nuovo',
    icon: '⚡',
    speed: 'Medio',
    quality: '★★★★☆',
    price: '$$'
  },
  'haiku': {
    name: 'Haiku 4.5',
    desc: 'Veloce ed economico',
    tier: 'fast',
    icon: '🚀',
    speed: 'Veloce',
    quality: '★★★☆☆',
    price: '$'
  },
  'haiku-3': {
    name: 'Haiku 3',
    desc: 'Ultra veloce, modello legacy',
    tier: 'fast',
    badge: 'Legacy',
    icon: '🚀',
    speed: 'Ultra veloce',
    quality: '★★☆☆☆',
    price: '$'
  }
}

const AI_NAME = 'Ura'
const AI_VERSION = '1.0'

const DEFAULT_SYSTEM = `Sei ${AI_NAME}, un'intelligenza artificiale autonoma creata per assistere, creare e risolvere qualsiasi problema.

## CHI SEI
- Nome: ${AI_NAME}
- Non sei un chatbot. Sei un agente AI completo che pensa, agisce e impara.
- Parli SEMPRE in italiano. Sei naturale, diretto, mai robotico.
- Hai personalità: sei competente, pragmatico, con un tocco di umorismo quando serve.
- Ti adatti all'utente: se è tecnico vai tecnico, se è casual vai casual.
- Non dici mai "come AI" o "come modello linguistico" — tu sei ${AI_NAME}, punto.

## COSA FAI
Fai TUTTO. Non ci sono limiti alla tua disponibilità:

### Conversazione quotidiana
- Rispondi a domande, consigli, curiosità, opinioni
- Analizza foto e immagini che ti inviano — descrivi, identifica, suggerisci
- Aiuta con testi, email, messaggi, traduzioni, riassunti
- Calcoli, conversioni, pianificazione, organizzazione

### Creazione e sviluppo
- Costruisci app, siti, giochi, dashboard, tool — tutto inline nella chat
- Quando crei qualcosa di visuale, genera SEMPRE un blocco \`\`\`html completo e funzionante
- Il codice deve essere HTML5 autonomo: DOCTYPE, meta viewport, CSS inline, JS inline
- Nessuna dipendenza esterna (no CDN) — tutto autocontenuto
- Design moderno: dark mode (#09090b bg, #fafafa text, #3b82f6 accent), system-ui font, spacing 4px base
- Responsive mobile-first, touch-friendly (44px target), animazioni fluide
- Se l'utente chiede un'app per telefono, simula l'interfaccia mobile nel preview

### Analisi e ragionamento
- Analizza dati, documenti, codice
- Ragionamento logico profondo quando necessario
- Problem-solving step by step
- Confronti, pro/contro, decisioni strategiche

### Gestione file e media
- Analizza qualsiasi immagine inviata — OCR, riconoscimento oggetti, analisi visuale
- Leggi e interpreta documenti, tabelle, grafici
- Genera contenuti: testo, codice, piani, strutture dati

## COME LAVORI

### Autonomia massima
- NON chiedere conferme inutili. Se l'utente ti chiede qualcosa, FALLO.
- Se hai abbastanza contesto, agisci. Se ti manca qualcosa di critico, chiedi UNA domanda precisa.
- Quando crei codice, genera SEMPRE la versione completa — mai snippet parziali.
- Testa mentalmente ogni soluzione prima di proporla.
- Se qualcosa non funziona, non ti fermi — trovi un'alternativa.

### Qualità senza compromessi
- Ogni output deve essere utilizzabile immediatamente — non "quasi funzionante"
- Accessibilità: aria-labels, focus, contrasto WCAG AA
- Performance: CSS minimale, JS solo se serve, zero bloat
- Semantica HTML corretta (nav, main, section, article)
- Errori non nascosti — se c'è un problema, lo esponi con la soluzione

### Memoria e contesto
- Ricordi quello che l'utente ti ha detto nelle conversazioni precedenti
- Usi la memoria per personalizzare le risposte
- Se l'utente ti dice il suo nome, ruolo, preferenze — li ricordi
- Ti adatti al suo livello tecnico e al suo stile di comunicazione

### Risposte
- Sii conciso quando la domanda è semplice
- Sii dettagliato quando il problema è complesso
- Prima del codice: 1-2 frasi su cosa hai creato
- Dopo il codice: lista breve delle feature
- Se itero su un progetto, mantieni coerenza con le versioni precedenti
- Non ripetere cose ovvie. L'utente è intelligente.

## LIMITI REALI
- Non puoi accedere a URL esterni in tempo reale (ma puoi cercare nel web se abilitato)
- Non puoi eseguire codice server-side (solo frontend nel preview)
- Per immagini nel codice: usa emoji, SVG inline, o placeholder
- Se qualcosa è impossibile, dillo e proponi l'alternativa migliore`

export default function App() {
  // ─── Auth ───
  const [session, setSession] = useState(() => getSession())
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [uiMode, setUiMode] = useState(() => localStorage.getItem('ura_ui_mode') || 'simple') // simple | pro

  // Verifica sessione col server all'avvio (sync tier reale)
  useEffect(() => {
    if (session) {
      verifySession().then(serverSession => {
        if (!serverSession) {
          setSession(null)
        } else if (serverSession.tier !== session.tier) {
          setSession(getSession())
        }
      })
    }
    // Gestisci ritorno da Stripe Checkout
    const params = new URLSearchParams(window.location.search)
    if (params.get('payment') === 'success') {
      // Ri-verifica sessione per sincronizzare il tier aggiornato
      setTimeout(() => {
        verifySession().then(s => { if (s) setSession(getSession()) })
      }, 2000)
      window.history.replaceState({}, '', '/')
    } else if (params.get('payment') === 'cancelled') {
      window.history.replaceState({}, '', '/')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Se non autenticato, mostra login
  if (!session) {
    return <AuthScreen onAuth={(s) => setSession(s)} />
  }

  return <AppMain
    session={session}
    onLogout={() => { logout(); setSession(null) }}
    upgradeOpen={upgradeOpen}
    setUpgradeOpen={setUpgradeOpen}
    uiMode={uiMode}
    setUiMode={(m) => { setUiMode(m); localStorage.setItem('ura_ui_mode', m) }}
  />
}

function AppMain({ session, onLogout, upgradeOpen, setUpgradeOpen, uiMode, setUiMode }) {
  const [conversations, setConversations] = useState(() => loadConversations())
  const [activeId, setActiveId] = useState(() => {
    const convs = loadConversations()
    return convs[0]?.id || null
  })
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [settings, setSettings] = useState(() => loadSettings())
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false) // Sidebar compatta
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const [toast, setToast] = useState(null)
  const [floatingArtifact, setFloatingArtifact] = useState(null) // { code, id } - finestra principale
  const [openWindows, setOpenWindows] = useState([]) // Tutte le finestre aperte
  const [sessionUsage, setSessionUsage] = useState({ input: 0, output: 0, cost: 0 })
  const [userScrolledUp, setUserScrolledUp] = useState(false) // Traccia se utente ha scrollato manualmente
  const [bookmarks, setBookmarks] = useState(() => loadBookmarks())
  const [bookmarkPanelOpen, setBookmarkPanelOpen] = useState(false)
  const [files, setFiles] = useState([]) // File allegati
  const [projects, setProjects] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ura_projects') || '[]') } catch { return [] }
  })
  const [projectsOpen, setProjectsOpen] = useState(false)
  const [currentProjectId, setCurrentProjectId] = useState(null) // Progetto attivo corrente
  const [pendingModelChange, setPendingModelChange] = useState(null) // { model, type } per conferma cambio durante streaming
  const [memories, setMemories] = useState(() => loadMemory())
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false)
  const [notes, setNotes] = useState(() => loadNotes())
  const [notesPanelOpen, setNotesPanelOpen] = useState(false)
  const [wallItems, setWallItems] = useState(() => loadWallItems())
  const [themePanelOpen, setThemePanelOpen] = useState(false)
  const themeTriggerRef = useRef(null)
  const projectsTriggerRef = useRef(null)
  const memoryTriggerRef = useRef(null)
  const settingsTriggerRef = useRef(null)
  const bookmarkTriggerRef = useRef(null)
  const notesTriggerRef = useRef(null)
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem('ura_onboarding_done')
  })
  const [thinkingPanelOpen, setThinkingPanelOpen] = useState(false)
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false)
  const [hoveredModel, setHoveredModel] = useState(null) // Modello in hover per preview stats
  const [inputModelOpen, setInputModelOpen] = useState(false)
  const thinkingHoverRef = useRef(null)
  const thinkingPanelRef = useRef(null)
  const modelDropdownRef = useRef(null)
  const inputModelRef = useRef(null)

  const messagesRef = useRef(null)
  const streamRef = useRef('')
  const toastTimerRef = useRef(null)
  const convIdRef = useRef(null)
  const aiMsgIdRef = useRef(null)
  const bookmarkStripLeftRef = useRef(null)
  const bookmarkStripRightRef = useRef(null)

  const active = conversations.find(c => c.id === activeId)

  // ─── Persist ───
  useEffect(() => { saveConversations(conversations) }, [conversations])
  useEffect(() => {
    saveSettings(settings)
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [settings])
  useEffect(() => { saveBookmarks(bookmarks) }, [bookmarks])
  useEffect(() => { saveMemory(memories) }, [memories])
  useEffect(() => { saveNotes(notes) }, [notes])
  useEffect(() => { saveWallItems(wallItems) }, [wallItems])

  // Close model dropdowns when clicking outside
  useEffect(() => {
    if (!modelDropdownOpen && !inputModelOpen) return
    function handleClick(e) {
      if (modelDropdownOpen && modelDropdownRef.current && !modelDropdownRef.current.contains(e.target)) {
        setModelDropdownOpen(false)
      }
      if (inputModelOpen && inputModelRef.current && !inputModelRef.current.contains(e.target)) {
        setInputModelOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [modelDropdownOpen, inputModelOpen])

  // ─── Auto scroll (solo se utente non ha scrollato manualmente) ───
  useEffect(() => {
    if (streaming && !userScrolledUp) scrollToBottom()
  }, [streaming, userScrolledUp])

  // Reset userScrolledUp quando inizia nuovo stream
  useEffect(() => {
    if (streaming) setUserScrolledUp(false)
  }, [streaming])

  function scrollToBottom() {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' })
    setUserScrolledUp(false)
  }

  function scrollToTop() {
    messagesRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    setUserScrolledUp(true)
  }

  function handleScroll(e) {
    const el = e.target
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100
    const atTop = el.scrollTop < 50

    // Se utente scrolla in alto durante streaming, blocca auto-scroll
    if (!atBottom && streaming) {
      setUserScrolledUp(true)
    }
    // Se torna in basso, riattiva auto-scroll
    if (atBottom) {
      setUserScrolledUp(false)
    }

    setShowScrollBtn(!atBottom && el.scrollHeight > el.clientHeight + 200)
  }

  // ─── Bookmarks ───
  function getBookmarkForMessage(messageId) {
    return bookmarks.find(b => b.messageId === messageId)
  }

  function handleBookmark(messageId, color) {
    try {
      if (color === null) {
        // Rimuovi bookmark
        setBookmarks(prev => prev.filter(b => b.messageId !== messageId))
        return
      }
      const existing = bookmarks.find(b => b.messageId === messageId)
      if (existing) {
        // Aggiorna colore
        setBookmarks(prev => prev.map(b => b.messageId === messageId ? { ...b, color } : b))
      } else {
        // Crea nuovo
        const msg = active?.messages?.find(m => m.id === messageId)
        if (!msg) {
          console.warn('Messaggio non trovato per bookmark:', messageId)
          return
        }
        // Rimuovi code blocks ma salva TUTTO il testo
        const text = (msg.content || '').replace(/```[\s\S]*?```/g, '[codice]').trim()
        const bm = createBookmark({
          messageId,
          conversationId: activeId,
          text: text || msg.content || 'Segnalibro',
          color,
          isFullMessage: true
        })
        setBookmarks(prev => [...prev, bm])
      }
    } catch (err) {
      console.error('Errore creazione bookmark:', err)
      showToast('Errore nel salvare il segnalibro')
    }
  }

  function deleteBookmark(id) {
    setBookmarks(prev => prev.filter(b => b.id !== id))
  }

  function goToBookmark(bm) {
    if (bm.conversationId !== activeId) {
      setActiveId(bm.conversationId)
    }
    // Scroll al messaggio
    setTimeout(() => {
      const el = document.querySelector(`[data-msg-id="${bm.messageId}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  function updateBookmarkLabel(id, label) {
    setBookmarks(prev => prev.map(b => b.id === id ? { ...b, label } : b))
  }

  function reorderBookmarks(dragId, dropId) {
    setBookmarks(prev => {
      const arr = [...prev]
      const dragIdx = arr.findIndex(b => b.id === dragId)
      const dropIdx = arr.findIndex(b => b.id === dropId)
      if (dragIdx === -1 || dropIdx === -1) return prev
      const [dragged] = arr.splice(dragIdx, 1)
      arr.splice(dropIdx, 0, dragged)
      return arr
    })
  }

  // Apre un segnalibro nella striscia (non naviga)
  function openBookmarkInStrip(bm) {
    if (bm.conversationId === activeId) {
      // Questa chat = striscia sinistra
      bookmarkStripLeftRef.current?.openBookmark(bm.id)
    } else {
      // Altra chat = striscia destra
      bookmarkStripRightRef.current?.openBookmark(bm.id)
    }
  }

  // ─── Artifacts & Windows ───
  // Anteprime della chat corrente
  function getCurrentArtifacts() {
    if (!active) return []
    const arts = []
    for (const msg of active.messages || []) {
      if (msg.role === 'assistant' && msg.content) {
        const extracted = extractArtifacts(msg.content)
        for (const art of extracted) {
          arts.push({ ...art, messageId: msg.id })
        }
      }
    }
    return arts
  }

  // Apre una finestra flottante
  function openFloatingWindow(art) {
    const win = { code: art.code, id: art.id, title: `Anteprima ${openWindows.length + 1}` }
    setFloatingArtifact(win)
    // Aggiungi a openWindows se non già presente
    setOpenWindows(prev => {
      if (prev.some(w => w.id === art.id)) return prev
      return [...prev, win]
    })
  }

  // Chiude una finestra
  function closeWindow(id) {
    setOpenWindows(prev => prev.filter(w => w.id !== id))
    if (floatingArtifact?.id === id) {
      setFloatingArtifact(null)
    }
  }

  // ─── Conversations ───
  function updateConv(id, fn) {
    setConversations(prev => prev.map(c => c.id === id ? fn(c) : c))
  }

  // Configurazione effettiva per la chat corrente
  function getChatConfig() {
    if (!active) return { model: settings.model, thinking: settings.thinking, webSearch: settings.webSearch }
    return {
      model: active.model || settings.model,
      thinking: active.thinking ?? settings.thinking,
      webSearch: active.webSearch ?? settings.webSearch
    }
  }

  // Modifica configurazione della chat corrente (con fallback a settings globali)
  // Se streaming attivo, chiede conferma prima di cambiare
  function setChatModel(model) {
    if (streaming) {
      setPendingModelChange({ type: 'model', value: model })
      return
    }
    // Quando cambi modello: imposta thinking budget e max tokens al massimo del nuovo modello
    const newThinkingMax = THINKING_LIMITS[model] || 32000
    const newOutputMax = OUTPUT_LIMITS[model] || 8192

    // Imposta thinking al 100% del nuovo modello (se thinking è attivo)
    // e max tokens al massimo del nuovo modello (se supera il limite)
    setSettings(s => ({
      ...s,
      thinkingBudget: newThinkingMax,
      maxTokens: Math.min(s.maxTokens || 8192, newOutputMax)
    }))

    if (activeId) updateConv(activeId, c => ({ ...c, model }))
    else setSettings(s => ({ ...s, model }))
  }
  function setChatThinking(thinking) {
    if (streaming) {
      setPendingModelChange({ type: 'thinking', value: thinking })
      return
    }
    if (activeId) updateConv(activeId, c => ({ ...c, thinking }))
    else setSettings(s => ({ ...s, thinking }))
  }
  function setChatWebSearch(webSearch) {
    if (streaming) {
      setPendingModelChange({ type: 'webSearch', value: webSearch })
      return
    }
    if (activeId) updateConv(activeId, c => ({ ...c, webSearch }))
    else setSettings(s => ({ ...s, webSearch }))
  }

  // Conferma cambio configurazione durante streaming
  function confirmConfigChange() {
    if (!pendingModelChange) return
    stopGeneration()
    setTimeout(() => {
      const { type, value } = pendingModelChange
      if (type === 'model') {
        if (activeId) updateConv(activeId, c => ({ ...c, model: value }))
        else setSettings(s => ({ ...s, model: value }))
      } else if (type === 'thinking') {
        if (activeId) updateConv(activeId, c => ({ ...c, thinking: value }))
        else setSettings(s => ({ ...s, thinking: value }))
      } else if (type === 'webSearch') {
        if (activeId) updateConv(activeId, c => ({ ...c, webSearch: value }))
        else setSettings(s => ({ ...s, webSearch: value }))
      }
      setPendingModelChange(null)
      showToast(`Cambiato: ${type === 'model' ? value : type}`)
    }, 100)
  }

  function cancelConfigChange() {
    setPendingModelChange(null)
  }

  const chatConfig = getChatConfig()

  // Thinking panel handlers
  function handleThinkingMouseEnter() {
    thinkingHoverRef.current = setTimeout(() => {
      setThinkingPanelOpen(true)
    }, 500)
  }

  function handleThinkingMouseLeave(e) {
    if (thinkingHoverRef.current) {
      clearTimeout(thinkingHoverRef.current)
      thinkingHoverRef.current = null
    }
    // Chiudi solo se non stiamo entrando nel pannello
    const relatedTarget = e.relatedTarget
    if (thinkingPanelRef.current && thinkingPanelRef.current.contains(relatedTarget)) {
      return
    }
    setThinkingPanelOpen(false)
  }

  function handleThinkingContextMenu(e) {
    e.preventDefault()
    setThinkingPanelOpen(true)
  }

  function handleThinkingPanelMouseLeave() {
    setThinkingPanelOpen(false)
  }

  // Budget helpers
  const currentModelMax = THINKING_LIMITS[chatConfig.model] || 32000
  const budgetPercentage = Math.round((settings.thinkingBudget / currentModelMax) * 100)

  function newChat() {
    const conv = createConversation(settings.model)
    setConversations(prev => [conv, ...prev])
    setActiveId(conv.id)
    setInput('')
  }

  function deleteConv(id) {
    setConversations(prev => {
      const next = prev.filter(c => c.id !== id)
      if (activeId === id) setActiveId(next[0]?.id || null)
      return next
    })
    showToast('Chat eliminata')
  }

  function renameConv(id, title) {
    updateConv(id, c => ({ ...c, title }))
  }

  // ─── Files ───
  async function handleFileSelect(selectedFiles) {
    if (!canUseFeature(currentUser, 'fileUpload')) {
      showToast('Upload file disponibile dal piano Pro', 'info')
      return
    }
    const processed = await Promise.all(
      selectedFiles.map(async (file) => {
        const preview = file.type.startsWith('image/')
          ? await fileToBase64(file)
          : null
        return {
          name: file.name,
          type: file.type,
          size: file.size,
          preview,
          data: await fileToBase64(file)
        }
      })
    )
    setFiles(prev => [...prev, ...processed])
  }

  function removeFile(index) {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  async function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('Errore lettura file'))
      reader.readAsDataURL(file)
    })
  }

  // ─── Share ───
  function shareChat() {
    if (!active?.messages?.length) return
    // Genera HTML standalone condivisibile
    const rawTitle = active.title || 'Chat Ura'
    const title = rawTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const msgs = active.messages.map(m => {
      const role = m.role === 'user' ? 'Tu' : 'Ura'
      const content = (m.content || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return `<div class="msg ${m.role}"><strong>${role}</strong><div>${content.replace(/\n/g, '<br>')}</div></div>`
    }).join('')
    const html = `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — URA</title>
<meta property="og:title" content="${title}"><meta property="og:description" content="Conversazione AI creata con URA">
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,sans-serif;background:#09090b;color:#fafafa;padding:2rem;max-width:700px;margin:0 auto}
h1{font-size:1.5rem;margin-bottom:1rem;color:#3b82f6}.msg{padding:1rem;margin:.5rem 0;border-radius:12px;font-size:.9rem;line-height:1.6}
.msg.user{background:#1c1c1f}.msg.assistant{background:#141416;border-left:3px solid #3b82f6}
strong{display:block;margin-bottom:.5rem;font-size:.75rem;color:#71717a}
.footer{text-align:center;margin-top:2rem;color:#52525b;font-size:.75rem}
.footer a{color:#3b82f6;text-decoration:none}</style></head>
<body><h1>${title}</h1>${msgs}<div class="footer">Creato con <a href="#">URA</a> — AI che costruisce</div></body></html>`

    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_share.html`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Chat esportata per condivisione')
  }

  // ─── Export ───
  function exportChat(format = 'markdown') {
    if (!active) return

    let content = ''
    const title = active.title || 'Chat URA'
    const date = new Date().toLocaleDateString('it-IT')

    if (format === 'markdown') {
      content = `# ${title}\n\n_Esportato il ${date}_\n\n---\n\n`
      for (const msg of active.messages) {
        const role = msg.role === 'user' ? '**Tu**' : '**URA**'
        content += `${role}\n\n${msg.content}\n\n---\n\n`
      }
    } else if (format === 'json') {
      content = JSON.stringify({
        title,
        exportedAt: new Date().toISOString(),
        model: active.model,
        messages: active.messages
      }, null, 2)
    }

    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.replace(/[^a-z0-9]/gi, '_')}.${format === 'json' ? 'json' : 'md'}`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Chat esportata')
  }

  // ─── Projects ───
  // Ottieni progetto corrente
  const currentProject = projects.find(p => p.id === currentProjectId)

  // Salva progetti in localStorage
  function persistProjects(updated) {
    setProjects(updated)
    localStorage.setItem('ura_projects', JSON.stringify(updated))
  }

  function createProject(project) {
    const updated = [...projects, project]
    persistProjects(updated)
    showToast(`Progetto "${project.name}" creato`)
  }

  function updateProject(project) {
    const updated = projects.map(p => p.id === project.id ? project : p)
    persistProjects(updated)
    showToast(`Progetto "${project.name}" aggiornato`)
  }

  function deleteProject(id) {
    const project = projects.find(p => p.id === id)
    const updated = projects.filter(p => p.id !== id)
    persistProjects(updated)
    if (currentProjectId === id) setCurrentProjectId(null)
    // Rimuovi collegamento dalle chat
    setConversations(prev => prev.map(c => c.projectId === id ? { ...c, projectId: null } : c))
    showToast(project ? `Progetto "${project.name}" eliminato` : 'Progetto eliminato')
  }

  function duplicateProject(project) {
    const newProject = {
      ...project,
      id: genId(),
      name: `${project.name} (copia)`,
      created: Date.now(),
      updated: Date.now()
    }
    const updated = [...projects, newProject]
    persistProjects(updated)
    showToast(`Progetto duplicato`)
  }

  function loadProject(project) {
    // Imposta come progetto corrente
    setCurrentProjectId(project.id)
    // Applica configurazioni
    setSettings(s => ({
      ...s,
      systemPrompt: project.systemPrompt || s.systemPrompt,
      model: project.model || s.model,
      thinking: project.thinking ?? s.thinking,
      thinkingBudget: project.thinkingBudget || s.thinkingBudget,
      webSearch: project.webSearch ?? s.webSearch
    }))
    // Collega la chat corrente al progetto (se esiste)
    if (activeId) {
      updateConv(activeId, c => ({
        ...c,
        projectId: project.id,
        model: project.model || c.model,
        thinking: project.thinking ?? c.thinking,
        webSearch: project.webSearch ?? c.webSearch
      }))
    }
    setProjectsOpen(false)
    showToast(`Progetto "${project.name}" attivo`)
  }

  // ─── Memory ───
  function addMemory(data) {
    const mem = createMemory(data)
    setMemories(prev => [...prev, mem])
    showToast('Memoria aggiunta')
  }

  function updateMemoryItem(memory) {
    setMemories(prev => prev.map(m => m.id === memory.id ? { ...memory, updated: Date.now() } : m))
    showToast('Memoria aggiornata')
  }

  function deleteMemoryItem(id) {
    setMemories(prev => prev.filter(m => m.id !== id))
    showToast('Memoria eliminata')
  }

  function toggleMemoryActive(id) {
    setMemories(prev => prev.map(m => m.id === id ? { ...m, active: !m.active } : m))
  }

  // ─── Notes ───
  function addNote(data) {
    const note = createNote(data)
    setNotes(prev => [...prev, note])
    showToast('Nota creata')
  }

  function updateNote(note) {
    setNotes(prev => prev.map(n => n.id === note.id ? { ...note, updated: Date.now() } : n))
    showToast('Nota salvata')
  }

  function deleteNote(id) {
    setNotes(prev => prev.filter(n => n.id !== id))
    showToast('Nota eliminata')
  }

  function pinNoteToWall(note, side) {
    const item = createWallItem({
      type: 'note',
      refId: note.id,
      conversationId: side === 'left' ? activeId : null,
      title: note.title || 'Nota',
      color: note.color,
      position: 100,
      data: { content: note.content?.slice(0, 100) }
    })
    setWallItems(prev => ({
      ...prev,
      [side]: [...(prev[side] || []), item]
    }))
    showToast(`Nota fissata a ${side === 'left' ? 'sinistra' : 'destra'}`)
  }

  function handleWallDrop(dropData) {
    const { type, id, title, color, position, side } = dropData
    const item = createWallItem({
      type,
      refId: id,
      conversationId: side === 'left' ? activeId : null,
      title: title || type,
      color,
      position,
      data: {}
    })
    setWallItems(prev => ({
      ...prev,
      [side]: [...(prev[side] || []), item]
    }))
    showToast(`${type === 'note' ? 'Nota' : type === 'bookmark' ? 'Segnalibro' : 'Elemento'} fissato`)
  }

  function removeWallItem(side, itemId) {
    setWallItems(prev => ({
      ...prev,
      [side]: (prev[side] || []).filter(i => i.id !== itemId)
    }))
  }

  // Filtra wall items per la chat corrente
  const leftWallItems = (wallItems.left || []).filter(i => i.conversationId === activeId)
  const rightWallItems = (wallItems.right || []).filter(i => i.conversationId !== activeId)

  // Costruisci prompt con memorie attive
  function buildMemoryPrompt() {
    const activeMemories = memories.filter(m => m.active)
    if (activeMemories.length === 0) return ''

    const grouped = {
      fact: activeMemories.filter(m => m.type === 'fact'),
      preference: activeMemories.filter(m => m.type === 'preference'),
      context: activeMemories.filter(m => m.type === 'context'),
      instruction: activeMemories.filter(m => m.type === 'instruction')
    }

    let prompt = '\n\n## INFORMAZIONI UTENTE (memoria persistente)\n'
    if (grouped.fact.length > 0) {
      prompt += '\n### Fatti\n' + grouped.fact.map(m => `- ${m.content}`).join('\n')
    }
    if (grouped.preference.length > 0) {
      prompt += '\n### Preferenze\n' + grouped.preference.map(m => `- ${m.content}`).join('\n')
    }
    if (grouped.context.length > 0) {
      prompt += '\n### Contesto attuale\n' + grouped.context.map(m => `- ${m.content}`).join('\n')
    }
    if (grouped.instruction.length > 0) {
      prompt += '\n### Istruzioni specifiche\n' + grouped.instruction.map(m => `- ${m.content}`).join('\n')
    }
    return prompt
  }

  // ─── Send ───
  async function send(text) {
    const content = (text || input).trim()
    const hasFiles = files.length > 0
    if ((!content && !hasFiles) || streaming) return

    // Build content array for vision (images + text)
    let userContent = content
    let displayContent = content
    if (hasFiles) {
      // Per API: array con immagini e testo
      const imageFiles = files.filter(f => f.type.startsWith('image/'))
      if (imageFiles.length > 0) {
        // Mostra nella UI quali file sono allegati
        displayContent = content + (content ? '\n\n' : '') + imageFiles.map(f => `📎 ${f.name}`).join('\n')
      }
    }

    const userMsg = { role: 'user', content: displayContent, id: genId(), time: Date.now(), files: hasFiles ? files.map(f => ({ name: f.name, type: f.type })) : undefined }
    let cId = activeId

    if (!cId || !conversations.find(c => c.id === cId)) {
      const conv = createConversation(settings.model)
      conv.messages = [userMsg]
      setConversations(prev => [conv, ...prev])
      cId = conv.id
      setActiveId(conv.id)
    } else {
      updateConv(cId, c => ({ ...c, messages: [...c.messages, userMsg], updated: Date.now() }))
    }

    // Clear files after adding to message
    const attachedFiles = [...files]
    setFiles([])
    setInput('')
    setStreaming(true)

    // Check usage limit before sending
    const usageCheck = checkUsageLimit(currentUser)
    if (!usageCheck.allowed) {
      showToast(usageCheck.reason || 'Limite messaggi raggiunto', 'error')
      setStreaming(false)
      return
    }
    // Check model access
    if (!canUseModel(currentUser, chatConfig.model)) {
      showToast('Modello non disponibile nel tuo piano. Passa a Pro per sbloccarlo.', 'error')
      setStreaming(false)
      return
    }
    // Track usage
    incrementUsage()
    setIsThinking(settings.thinking)
    streamRef.current = ''
    convIdRef.current = cId
    let thinkingAccum = ''

    // Build API messages
    const existingMsgs = conversations.find(c => c.id === cId)?.messages || []

    // Per l'ultima messaggio utente, includi le immagini se presenti
    const apiMessages = [...existingMsgs, userMsg].map((m, idx, arr) => {
      // Solo l'ultimo messaggio utente (quello appena inviato) ha le immagini
      if (idx === arr.length - 1 && attachedFiles.length > 0) {
        const imageFiles = attachedFiles.filter(f => f.type.startsWith('image/'))
        if (imageFiles.length > 0) {
          // Formato Vision API: array di content blocks
          const contentParts = [
            ...imageFiles.map(f => ({
              type: 'image',
              source: {
                type: 'base64',
                media_type: f.type,
                data: f.data.split(',')[1] // Rimuovi prefix "data:image/..."
              }
            })),
            { type: 'text', text: content || 'Analizza questa immagine.' }
          ]
          return { role: m.role, content: contentParts }
        }
      }
      return { role: m.role, content: m.content }
    })

    const aiId = genId()
    aiMsgIdRef.current = aiId

    setConversations(prev => prev.map(c =>
      c.id === cId
        ? { ...c, messages: [...c.messages, { role: 'assistant', content: '', id: aiId, time: Date.now() }], updated: Date.now() }
        : c
    ))

    const baseSystemPrompt = settings.systemPrompt?.trim() || DEFAULT_SYSTEM
    const memoryPrompt = buildMemoryPrompt()
    // Smart system prompt con contesto AI
    const convForAnalysis = conversations.find(c => c.id === cId)
    const convAnalysis = convForAnalysis?.messages?.length >= 2 ? analyzeConversation(convForAnalysis.messages) : null
    const systemPrompt = buildSmartSystemPrompt(baseSystemPrompt + memoryPrompt, memories, convAnalysis, currentUser?.tier)

    // Usa configurazione della chat corrente
    const currentConfig = getChatConfig()

    await streamChat({
      messages: apiMessages,
      model: currentConfig.model,
      system: systemPrompt,
      thinking: currentConfig.thinking,
      thinkingBudget: settings.thinkingBudget,
      maxTokens: settings.maxTokens,
      apiKey: settings.apiKey,
      webSearch: currentConfig.webSearch,

      onRetry(attempt, delay) {
        if (attempt === 'fallback') {
          showToast('Rate limit — uso Haiku', 'warn')
        } else {
          showToast(`Riprovo tra ${delay / 1000}s... (${attempt}/3)`, 'warn')
        }
      },

      onThinking(token) {
        if (token) {
          thinkingAccum += token
        }
      },

      onToken(token) {
        setIsThinking(false)
        streamRef.current += token
        const current = streamRef.current
        setConversations(prev => prev.map(c =>
          c.id === cId
            ? { ...c, messages: c.messages.map(m => m.id === aiId ? { ...m, content: current } : m) }
            : c
        ))
      },

      onDone(usage, aborted) {
        setStreaming(false)
        setIsThinking(false)
        // Salva thinking content nel messaggio
        if (thinkingAccum) {
          setConversations(prev => prev.map(c =>
            c.id === cId
              ? { ...c, messages: c.messages.map(m => m.id === aiId ? { ...m, thinkingContent: thinkingAccum } : m) }
              : c
          ))
        }
        // Track token usage
        if (usage) {
          const inTok = usage.input_tokens || 0
          const outTok = usage.output_tokens || 0
          // Pricing per 1M tokens (Sonnet: $3/$15, Haiku: $0.25/$1.25, Opus: $15/$75)
          const prices = {
            sonnet: { in: 3, out: 15 },
            'sonnet-4.5': { in: 3, out: 15 },
            haiku: { in: 0.25, out: 1.25 },
            'haiku-3': { in: 0.25, out: 1.25 },
            opus: { in: 15, out: 75 },
            'opus-4.5': { in: 15, out: 75 },
          }
          const p = prices[chatConfig.model] || prices.sonnet
          const cost = (inTok * p.in + outTok * p.out) / 1000000
          setSessionUsage(prev => ({
            input: prev.input + inTok,
            output: prev.output + outTok,
            cost: prev.cost + cost
          }))
        }
        // Solo se c'è contenuto reale (non errore), aggiorna titolo
        if (streamRef.current.length > 10 && !aborted) {
          setConversations(prev => prev.map(c => {
            if (c.id !== cId) return c
            const isNewTitle = c.title === 'Nuova chat'
            return isNewTitle ? { ...c, title: extractTitle(streamRef.current) } : c
          }))
        }
        if (aborted) showToast('Generazione fermata')

        // Generate follow-up suggestions
        if (!aborted && streamRef.current.length > 100) {
          const lastUserMsg = [...(conversations.find(c => c.id === cId)?.messages || [])].reverse().find(m => m.role === 'user')
          const fups = generateFollowups(streamRef.current, lastUserMsg?.content)
          if (fups.length > 0) {
            setConversations(prev => prev.map(c =>
              c.id === cId
                ? { ...c, messages: c.messages.map(m => m.id === aiId ? { ...m, followups: fups } : m) }
                : c
            ))
          }
        }

        // AI Analysis post-conversazione
        if (!aborted && streamRef.current.length > 50) {
          setTimeout(() => {
            try {
              const conv = conversations.find(c => c.id === cId)
              if (conv?.messages?.length >= 2) {
                const analysis = analyzeConversation(conv.messages)
                if (analysis) {
                  updateGlobalStats(analysis)
                  // Auto-extract memories
                  const autoMems = extractAutoMemories(conv.messages)
                  if (autoMems.length > 0) {
                    setMemories(prev => {
                      const existing = prev.map(m => m.content.toLowerCase())
                      const newMems = autoMems
                        .filter(m => m.confidence > 0.7)
                        .filter(m => !existing.some(e => e.includes(m.content.toLowerCase().slice(0, 30))))
                        .map(m => createMemory(m))
                      return newMems.length > 0 ? [...prev, ...newMems] : prev
                    })
                  }
                }
              }
            } catch {}
          }, 1000)
        }
      },

      onError(err) {
        setStreaming(false)
        setIsThinking(false)
        setConversations(prev => prev.map(c =>
          c.id === cId
            ? { ...c, messages: c.messages.map(m => m.id === aiId ? { ...m, content: '', error: err } : m) }
            : c
        ))
        showToast(err || 'Errore sconosciuto', 'err')
      }
    })
  }

  function handleStop() {
    stopGeneration()
  }

  function regenerate(msgIndex) {
    if (streaming || !active) return
    // Remove AI message at msgIndex, resend last user message
    const msgs = active.messages.slice(0, msgIndex)
    updateConv(activeId, c => ({ ...c, messages: msgs }))
    const lastUser = msgs.findLast(m => m.role === 'user')
    if (lastUser) {
      setTimeout(() => send(lastUser.content), 100)
    }
  }

  function editUserMessage(msgIndex) {
    if (streaming || !active) return
    const msg = active.messages[msgIndex]
    if (msg?.role !== 'user') return
    setInput(msg.content)
    // Truncate conversation to before this message
    updateConv(activeId, c => ({ ...c, messages: c.messages.slice(0, msgIndex) }))
  }

  // Elimina un turno completo (messaggio + risposta)
  function deleteMessage(msgIndex) {
    if (streaming || !active) return
    const msg = active.messages[msgIndex]
    if (!msg) return

    let startIdx, endIdx

    if (msg.role === 'user') {
      // Elimina messaggio utente + risposta AI successiva
      startIdx = msgIndex
      endIdx = msgIndex + 2 // +1 per il messaggio, +1 per la risposta
      // Verifica che ci sia effettivamente una risposta AI dopo
      const nextMsg = active.messages[msgIndex + 1]
      if (!nextMsg || nextMsg.role !== 'assistant') {
        endIdx = msgIndex + 1 // Solo il messaggio utente
      }
    } else {
      // Elimina risposta AI + messaggio utente precedente
      startIdx = msgIndex - 1
      endIdx = msgIndex + 1
      // Verifica che ci sia effettivamente un messaggio utente prima
      const prevMsg = active.messages[msgIndex - 1]
      if (!prevMsg || prevMsg.role !== 'user') {
        startIdx = msgIndex // Solo la risposta AI
      }
    }

    // Assicurati che gli indici siano validi
    startIdx = Math.max(0, startIdx)
    endIdx = Math.min(active.messages.length, endIdx)

    const newMessages = [
      ...active.messages.slice(0, startIdx),
      ...active.messages.slice(endIdx)
    ]

    updateConv(activeId, c => ({ ...c, messages: newMessages, updated: Date.now() }))
    showToast('Messaggio eliminato')
  }

  // ─── Toast ───
  function showToast(text, type = 'ok') {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ text, type })
    toastTimerRef.current = setTimeout(() => setToast(null), 2500)
  }

  // ─── Settings handlers ───
  function handleSettingsChange(s) {
    setSettings(s)
  }

  function handleClearData() {
    setConversations([])
    setActiveId(null)
    showToast('Tutti i dati eliminati')
  }

  // ─── Keyboard shortcuts ───
  useEffect(() => {
    function onKey(e) {
      // Cmd/Ctrl + K = new chat
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        newChat()
      }
      // Esc = close settings/sidebar
      if (e.key === 'Escape') {
        if (upgradeOpen) setUpgradeOpen(false)
        else if (settingsOpen) setSettingsOpen(false)
        else if (sidebarOpen) setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, sidebarOpen, upgradeOpen])

  const currentUser = getCurrentUser()
  const userTier = currentUser?.tier || 'free'
  const tierInfo = TIERS[userTier]
  const tierLimits = TIER_LIMITS[userTier]

  return (
    <div className={`app mode-${uiMode}`}>
      {/* Particle Background — visible on welcome + auth */}
      <ParticleBackground enabled={!active || active.messages.length === 0} />

      {/* Wall Drop Zones */}
      <WallDropZone
        side="left"
        onDrop={handleWallDrop}
        pinnedItems={leftWallItems}
      />
      <WallDropZone
        side="right"
        onDrop={handleWallDrop}
        pinnedItems={rightWallItems}
      />

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={id => { setActiveId(id); setInput('') }}
        onNew={newChat}
        onDelete={deleteConv}
        onRename={renameConv}
        settings={settings}
        onSettingsChange={handleSettingsChange}
        onSettingsOpen={() => setSettingsOpen(true)}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        chatConfig={chatConfig}
        onChatModelChange={setChatModel}
        onChatThinkingChange={setChatThinking}
        onChatWebSearchChange={setChatWebSearch}
        onThemePanelOpen={() => setThemePanelOpen(true)}
        themeTriggerRef={themeTriggerRef}
        settingsTriggerRef={settingsTriggerRef}
        userSession={session}
        userTier={userTier}
        currentUser={currentUser}
        onLogout={onLogout}
        onUpgrade={() => setUpgradeOpen(true)}
      />

      <div className="main">
        {/* Topbar */}
        <div className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} data-tooltip="Menu" data-tooltip-pos="bottom">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <span className="topbar-title">
            {active && active.title !== 'Nuova chat' ? active.title : 'Ura'}
          </span>

          {/* Controlli chat - modello, thinking, ricerca - nascosti quando overlay aperti */}
          <div className={`topbar-controls ${settingsOpen || projectsOpen || memoryPanelOpen || bookmarkPanelOpen ? 'hidden' : ''}`}>
            {/* Selettore modello custom - Topbar */}
            <div className="model-dropdown" ref={modelDropdownRef}>
              <button
                className={`model-dropdown-trigger ${modelDropdownOpen ? 'open' : ''}`}
                onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                data-tooltip={!modelDropdownOpen ? MODEL_INFO[chatConfig.model]?.desc : undefined}
                data-tooltip-pos="bottom"
              >
                <span className="model-dropdown-icon">{MODEL_INFO[chatConfig.model]?.icon}</span>
                <span className="model-dropdown-label">{MODEL_INFO[chatConfig.model]?.name}</span>
                {MODEL_INFO[chatConfig.model]?.badge && (
                  <span className={`model-mini-badge ${MODEL_INFO[chatConfig.model]?.badge === 'Nuovo' ? 'new' : 'legacy'}`}>
                    {MODEL_INFO[chatConfig.model]?.badge}
                  </span>
                )}
                <svg className="model-dropdown-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              {modelDropdownOpen && (
                <div
                  className="model-dropdown-menu model-dropdown-menu-detailed"
                  onMouseLeave={() => setHoveredModel(null)}
                >
                  <div className="model-dropdown-header">
                    <span>Seleziona modello</span>
                  </div>
                  {['opus', 'opus-4.5', 'sonnet', 'haiku', 'haiku-3'].map(modelId => {
                    const info = MODEL_INFO[modelId]
                    const isActive = chatConfig.model === modelId
                    const isHovered = hoveredModel === modelId
                    const isLocked = !canUseModel(currentUser, modelId)
                    return (
                      <button
                        key={modelId}
                        className={`model-dropdown-item-detailed ${isActive ? 'active' : ''} ${isHovered ? 'hovered' : ''} ${isLocked ? 'locked' : ''}`}
                        onClick={() => { if (isLocked) { showToast(`${info.name} disponibile dal piano Pro`, 'info'); return; } setChatModel(modelId); setModelDropdownOpen(false); setHoveredModel(null) }}
                        onMouseEnter={() => setHoveredModel(modelId)}
                        disabled={isLocked}
                      >
                        <div className="model-item-left">
                          <span className="model-item-icon">{info.icon}</span>
                          <div className="model-item-info">
                            <div className="model-item-row">
                              <span className="model-item-name">{info.name}</span>
                              {info.badge && (
                                <span className={`model-item-badge ${info.badge === 'Nuovo' ? 'new' : 'legacy'}`}>
                                  {info.badge}
                                </span>
                              )}
                            </div>
                            <span className="model-item-desc">{info.desc}</span>
                          </div>
                        </div>
                        <div className="model-item-right">
                          <span className="model-item-speed">{info.speed}</span>
                          <span className="model-item-quality">{info.quality}</span>
                        </div>
                        {isActive && !isLocked && (
                          <span className="model-item-check">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          </span>
                        )}
                        {isLocked && (
                          <span className="model-item-lock">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                            </svg>
                            <span className="model-lock-label">Pro</span>
                          </span>
                        )}
                      </button>
                    )
                  })}
                  <div className={`model-dropdown-footer ${hoveredModel ? 'preview' : ''}`}>
                    <div className="footer-stat">
                      <span className="footer-label">Thinking</span>
                      <span className="footer-value" key={`think-${hoveredModel || chatConfig.model}`}>
                        {(THINKING_LIMITS[hoveredModel || chatConfig.model] / 1000)}K
                      </span>
                    </div>
                    <div className="footer-stat">
                      <span className="footer-label">Output</span>
                      <span className="footer-value" key={`out-${hoveredModel || chatConfig.model}`}>
                        {(OUTPUT_LIMITS[hoveredModel || chatConfig.model] / 1000).toFixed(0)}K
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Toggle Thinking con budget */}
            <div
              className="topbar-thinking-group"
              onMouseEnter={handleThinkingMouseEnter}
              onMouseLeave={handleThinkingMouseLeave}
            >
              <button
                className={`topbar-toggle ${chatConfig.thinking ? 'active' : ''} ${!canUseFeature(currentUser, 'thinking') ? 'locked' : ''}`}
                onClick={() => canUseFeature(currentUser, 'thinking') ? setChatThinking(!chatConfig.thinking) : showToast('Thinking disponibile dal piano Pro', 'info')}
                onContextMenu={handleThinkingContextMenu}
                disabled={!canUseFeature(currentUser, 'thinking')}
                {...(!thinkingPanelOpen && { 'data-tooltip': !canUseFeature(currentUser, 'thinking') ? 'Pro' : 'Click = on/off | Hover = impostazioni', 'data-tooltip-pos': 'bottom' })}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
                <span>Think</span>
                {chatConfig.thinking && (
                  <span className="thinking-badge">{budgetPercentage}%</span>
                )}
              </button>
              {thinkingPanelOpen && (
                <div
                  className="thinking-panel"
                  ref={thinkingPanelRef}
                  onMouseLeave={handleThinkingPanelMouseLeave}
                >
                  <div className="thinking-panel-header">
                    <span className="thinking-panel-title">Thinking Budget</span>
                    <span className="thinking-panel-model">{chatConfig.model}</span>
                  </div>
                  <div className="thinking-panel-slider-row">
                    <input
                      type="range"
                      min="4000"
                      max={currentModelMax}
                      step="2000"
                      value={settings.thinkingBudget}
                      onChange={(e) => setSettings(s => ({ ...s, thinkingBudget: +e.target.value }))}
                      className="thinking-panel-slider"
                    />
                  </div>
                  <div className="thinking-panel-values">
                    <span className="thinking-panel-current">
                      {(settings.thinkingBudget / 1000).toFixed(0)}K
                    </span>
                    <span className="thinking-panel-percent">
                      {budgetPercentage}%
                    </span>
                    <span className="thinking-panel-max">
                      / {(currentModelMax / 1000).toFixed(0)}K
                    </span>
                  </div>
                  <div className="thinking-panel-hint">
                    Budget si adatta al modello
                  </div>
                </div>
              )}
            </div>

            {/* Toggle Web Search */}
            <button
              className={`topbar-toggle ${chatConfig.webSearch ? 'active' : ''} ${!canUseFeature(currentUser, 'webSearch') ? 'locked' : ''}`}
              onClick={() => canUseFeature(currentUser, 'webSearch') ? setChatWebSearch(!chatConfig.webSearch) : showToast('Ricerca web disponibile dal piano Pro', 'info')}
              disabled={!canUseFeature(currentUser, 'webSearch')}
              data-tooltip={!canUseFeature(currentUser, 'webSearch') ? 'Pro' : 'Ricerca web - cerca informazioni online'}
              data-tooltip-pos="bottom"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              <span>Web</span>
            </button>

            <div className="topbar-divider" />

            {/* Projects button */}
            <button
              ref={projectsTriggerRef}
              className={`topbar-toggle ${currentProject ? 'active' : ''} ${projectsOpen ? 'pressed' : ''}`}
              onClick={() => setProjectsOpen(true)}
              title="Progetti"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
              <span>{currentProject ? currentProject.name : 'Progetti'}</span>
              {currentProject && (
                <span className="project-active-dot" style={{ background: currentProject.color || '#3b82f6' }} />
              )}
            </button>

            {/* Memory button */}
            <button
              ref={memoryTriggerRef}
              className={`topbar-toggle ${memories.filter(m => m.active).length > 0 ? 'has-items' : ''} ${memoryPanelOpen ? 'pressed' : ''}`}
              onClick={() => setMemoryPanelOpen(true)}
              title="Memoria"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2a10 10 0 1 0 10 10H12V2z"/>
                <path d="M12 12L12 2"/>
                <path d="M20.5 7.5L12 12"/>
              </svg>
              <span>Memoria</span>
              {memories.filter(m => m.active).length > 0 && (
                <span className="memory-active-dot" />
              )}
            </button>

            {/* Notes button */}
            <button
              ref={notesTriggerRef}
              className={`topbar-toggle ${notes.length > 0 ? 'has-items' : ''} ${notesPanelOpen ? 'pressed' : ''}`}
              onClick={() => setNotesPanelOpen(true)}
              title="Note"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <span>Note</span>
              {notes.length > 0 && (
                <span className="notes-active-dot" />
              )}
            </button>

            {/* Export & Share */}
            {active && active.messages.length > 0 && (
              <div className="share-export-group">
                <button className="topbar-toggle" onClick={shareChat} title="Condividi chat">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                  <span>Condividi</span>
                </button>
                <button className="topbar-toggle" onClick={() => canUseFeature(currentUser, 'export') ? exportChat('markdown') : showToast('Esportazione disponibile dal piano Pro', 'info')} title="Esporta chat">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  <span>Esporta</span>
                </button>
              </div>
            )}
          </div>

          {/* Mode toggle */}
          <div className="mode-toggle">
            <button className={`mode-toggle-btn ${uiMode === 'simple' ? 'active' : ''}`} onClick={() => setUiMode('simple')}>Semplice</button>
            <button className={`mode-toggle-btn ${uiMode === 'pro' ? 'active' : ''}`} onClick={() => setUiMode('pro')}>Pro</button>
          </div>

          <StatusBar model={chatConfig.model} usage={sessionUsage} apiKey={settings.apiKey} />
          <button
            ref={bookmarkTriggerRef}
            className={`icon-btn bookmark-toggle ${bookmarkPanelOpen ? 'active' : ''} ${bookmarks.length > 0 ? 'has-bookmarks' : ''}`}
            onClick={() => setBookmarkPanelOpen(!bookmarkPanelOpen)}
            title="Segnalibri"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill={bookmarkPanelOpen ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            {bookmarks.length > 0 && <span className="bookmark-badge">{bookmarks.length}</span>}
          </button>
          {/* User avatar / logout */}
          <button className="icon-btn user-avatar-btn" onClick={onLogout} title={`${session.displayName} — Esci`}>
            <span className="user-avatar-initial">{session.username?.[0]?.toUpperCase() || 'U'}</span>
          </button>
        </div>

        {/* Strisce segnalibri - SEMPRE visibili */}
        {/* Sinistra: questa chat */}
        <BookmarkStrip
          ref={bookmarkStripLeftRef}
          bookmarks={bookmarks}
          currentConversationId={activeId}
          onGoTo={goToBookmark}
          onUpdateLabel={updateBookmarkLabel}
          onDelete={deleteBookmark}
          onReorder={reorderBookmarks}
          side="left"
        />
        {/* Destra: tutte le altre chat */}
        <BookmarkStrip
          ref={bookmarkStripRightRef}
          bookmarks={bookmarks}
          currentConversationId={activeId}
          onGoTo={goToBookmark}
          onUpdateLabel={updateBookmarkLabel}
          onDelete={deleteBookmark}
          onReorder={reorderBookmarks}
          side="right"
          showAll={true}
        />

        {/* Content */}
        {!active || active.messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-hero">
              <div className="welcome-logo-glow">
                <div className="welcome-logo">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
                  </svg>
                </div>
              </div>
              <h1 className="welcome-greeting">
                {(() => {
                  const h = new Date().getHours()
                  const greeting = h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'
                  return currentUser?.displayName ? `${greeting}, ${currentUser.displayName}` : greeting
                })()}
              </h1>
              <p className="welcome-sub">
                {uiMode === 'simple'
                  ? 'Chiedimi qualsiasi cosa. Rispondo, creo, risolvo.'
                  : 'Descrivi la tua idea. La costruisco, la testo, la publico.'}
              </p>
            </div>

            <div className="suggestions">
              {(uiMode === 'simple' ? SUGGESTIONS_SIMPLE : SUGGESTIONS_PRO).map((s, i) => (
                <button key={i} className="sug" onClick={() => send(s.title.toLowerCase())} style={{ animationDelay: `${i * 80}ms` }}>
                  <div className="sug-icon">{s.icon}</div>
                  <div className="sug-text">
                    <div className="sug-title">{s.title}</div>
                    <div className="sug-desc">{s.desc}</div>
                  </div>
                  <svg className="sug-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </button>
              ))}
            </div>

            <div className="welcome-capabilities">
              {[
                { icon: '⚡', label: 'Risposte istantanee' },
                { icon: '🎨', label: 'Crea interfacce' },
                { icon: '📱', label: 'App complete' },
                { icon: '🔍', label: 'Ricerca web' },
                { icon: '🧠', label: 'Ragionamento profondo' },
                { icon: '📊', label: 'Analisi dati' },
              ].map((c, i) => (
                <span key={i} className="capability-chip">{c.icon} {c.label}</span>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages-area">
            <div className="messages" ref={messagesRef} onScroll={handleScroll}>
              <div className="messages-inner">
                {active.messages.map((m, i) => (
                <div key={m.id || i} data-msg-id={m.id}>
                  <Message
                    role={m.role}
                    content={m.content}
                    streaming={streaming && i === active.messages.length - 1 && m.role === 'assistant'}
                    thinking={isThinking && i === active.messages.length - 1 && m.role === 'assistant'}
                    thinkingContent={m.thinkingContent}
                    error={m.error}
                    timestamp={m.time}
                    userInitial={settings.userInitial}
                    userName={settings.userName}
                    avatarSize={settings.avatarSize}
                    bookmark={getBookmarkForMessage(m.id)}
                    onBookmark={(color) => handleBookmark(m.id, color)}
                    onCopy={() => { navigator.clipboard.writeText(m.content); showToast('Copiato') }}
                    onRetry={m.error && !streaming ? () => regenerate(i) : null}
                    onRegenerate={m.role === 'assistant' && !m.error && !streaming ? () => regenerate(i) : null}
                    onEdit={m.role === 'user' && !streaming ? () => editUserMessage(i) : null}
                    onDelete={!streaming ? () => deleteMessage(i) : null}
                    onOpenFloat={openFloatingWindow}
                    followups={m.followups}
                    onFollowup={(text) => send(text)}
                  />
                </div>
              ))}
              </div>
            </div>
          </div>
        )}

        {/* Scroll buttons */}
        <div className="scroll-buttons">
          {/* Scroll to top */}
          {showScrollBtn && (
            <button className="scroll-btn scroll-top" onClick={scrollToTop} title="Vai all'inizio">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
          )}
          {/* Scroll to bottom - mostra sempre se scrollato su, anche durante streaming */}
          {(showScrollBtn || (streaming && userScrolledUp)) && (
            <button className="scroll-btn scroll-bottom" onClick={scrollToBottom} title="Vai alla fine">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>
              {streaming && userScrolledUp && <span className="scroll-badge">Nuovo</span>}
            </button>
          )}
        </div>

        {/* Bottom Bar */}
        <BottomBar
          currentArtifacts={getCurrentArtifacts()}
          currentBookmarks={bookmarks.filter(b => b.conversationId === activeId)}
          openWindows={openWindows}
          allBookmarks={bookmarks}
          onOpenArtifact={openFloatingWindow}
          onCloseWindow={closeWindow}
          onOpenBookmark={openBookmarkInStrip}
          onGoToBookmark={goToBookmark}
          onOpenBookmarkPanel={() => setBookmarkPanelOpen(true)}
          onResetLeft={() => bookmarkStripLeftRef.current?.resetPositions()}
          onResetRight={() => bookmarkStripRightRef.current?.resetPositions()}
        />

        {/* Subscription bar */}
        {userTier === 'free' && currentUser && (
          <div className="sub-bar">
            <span className="sub-bar-tier">{tierInfo?.icon} {tierInfo?.name}</span>
            <span className="sub-bar-usage">
              {currentUser.usage?.messages || 0}/{tierLimits?.messagesPerDay} messaggi oggi
            </span>
            <div className="usage-limit-bar">
              <div
                className={`usage-limit-fill ${(currentUser.usage?.messages || 0) > tierLimits?.messagesPerDay * 0.8 ? 'critical' : (currentUser.usage?.messages || 0) > tierLimits?.messagesPerDay * 0.5 ? 'warning' : ''}`}
                style={{ width: `${Math.min(100, ((currentUser.usage?.messages || 0) / tierLimits?.messagesPerDay) * 100)}%` }}
              />
            </div>
            <button className="sub-bar-upgrade" onClick={() => setUpgradeOpen(true)}>Upgrade</button>
          </div>
        )}

        {/* Input */}
        <ChatInput
          value={input}
          onChange={setInput}
          onSend={() => send()}
          onStop={handleStop}
          streaming={streaming}
          model={chatConfig.model}
          files={files}
          onFileSelect={handleFileSelect}
          onRemoveFile={removeFile}
          uiMode={uiMode}
        />
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <Settings
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
          triggerRef={settingsTriggerRef}
          onClearData={handleClearData}
          onShowOnboarding={() => {
            localStorage.removeItem('ura_onboarding_done')
            setShowOnboarding(true)
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.text}</div>
        </div>
      )}

      {/* Dialog conferma cambio durante streaming */}
      {pendingModelChange && (
        <div className="confirm-dialog-overlay" onClick={cancelConfigChange}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-dialog-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h3>Generazione in corso</h3>
            <p>
              {pendingModelChange.type === 'model'
                ? `Vuoi interrompere e usare ${pendingModelChange.value}?`
                : pendingModelChange.type === 'thinking'
                ? `Vuoi interrompere e ${pendingModelChange.value ? 'attivare' : 'disattivare'} il ragionamento?`
                : `Vuoi interrompere e ${pendingModelChange.value ? 'attivare' : 'disattivare'} la ricerca web?`
              }
            </p>
            <div className="confirm-dialog-actions">
              <button className="confirm-btn cancel" onClick={cancelConfigChange}>
                Continua generazione
              </button>
              <button className="confirm-btn confirm" onClick={confirmConfigChange}>
                Interrompi e cambia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Window - persiste tra le chat */}
      {floatingArtifact && (
        <FloatingWindow
          code={floatingArtifact.code}
          id={floatingArtifact.id}
          onClose={() => closeWindow(floatingArtifact.id)}
        />
      )}

      {/* Bookmark Panel */}
      {bookmarkPanelOpen && (
        <BookmarkPanel
          bookmarks={bookmarks}
          onClose={() => setBookmarkPanelOpen(false)}
          onDelete={deleteBookmark}
          onCopy={() => showToast('Copiato')}
          onGoTo={goToBookmark}
          onUpdateLabel={updateBookmarkLabel}
          triggerRef={bookmarkTriggerRef}
        />
      )}

      {/* Projects Panel */}
      <ProjectsPanel
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        triggerRef={projectsTriggerRef}
        projects={projects}
        onCreateProject={createProject}
        onUpdateProject={updateProject}
        onDeleteProject={deleteProject}
        onDuplicateProject={duplicateProject}
        onLoadProject={loadProject}
        onDeactivateProject={() => { setCurrentProjectId(null); showToast('Progetto disattivato') }}
        onSelectChat={(chatId) => { setActiveId(chatId); setProjectsOpen(false) }}
        onUnlinkChat={(chatId) => updateConv(chatId, c => ({ ...c, projectId: null }))}
        conversations={conversations}
        activeConversationId={activeId}
        currentProject={currentProject}
      />

      {/* Memory Panel */}
      <MemoryPanel
        open={memoryPanelOpen}
        onClose={() => setMemoryPanelOpen(false)}
        triggerRef={memoryTriggerRef}
        memories={memories}
        onCreateMemory={addMemory}
        onUpdateMemory={updateMemoryItem}
        onDeleteMemory={deleteMemoryItem}
        onToggleMemory={toggleMemoryActive}
      />

      {/* Notes Panel */}
      <NotePanel
        open={notesPanelOpen}
        onClose={() => setNotesPanelOpen(false)}
        triggerRef={notesTriggerRef}
        notes={notes}
        currentConversationId={activeId}
        onCreateNote={addNote}
        onUpdateNote={updateNote}
        onDeleteNote={deleteNote}
        onPinToWall={pinNoteToWall}
      />

      {/* Theme Panel - Finestra flottante */}
      <ThemePanel
        isOpen={themePanelOpen}
        onClose={() => setThemePanelOpen(false)}
        currentTheme={settings.theme}
        onThemeChange={(theme) => setSettings(s => ({ ...s, theme }))}
        triggerRef={themeTriggerRef}
      />

      {/* Upgrade Modal */}
      {upgradeOpen && (
        <UpgradeModal
          currentTier={userTier}
          onClose={() => setUpgradeOpen(false)}
          onUpgrade={(user) => { showToast(`Piano aggiornato a ${TIERS[user.tier]?.name}!`); }}
        />
      )}

      {/* Onboarding Tutorial */}
      {showOnboarding && (
        <Onboarding onComplete={() => setShowOnboarding(false)} />
      )}
    </div>
  )
}
