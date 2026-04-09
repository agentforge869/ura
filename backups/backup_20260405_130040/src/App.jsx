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
import { streamChat, stopGeneration } from './lib/api'
import {
  loadConversations, saveConversations, loadSettings, saveSettings,
  createConversation, extractTitle, genId,
  loadBookmarks, saveBookmarks, createBookmark, extractArtifacts
} from './lib/store'

const SUGGESTIONS = [
  { title: 'Crea un sito', desc: 'Landing page, portfolio, blog' },
  { title: 'Analizza dati', desc: 'Grafici, tabelle, dashboard' },
  { title: 'Scrivi codice', desc: 'App, script, automazione' },
  { title: 'Disegna UI', desc: 'Form, componenti, layout' },
]

const DEFAULT_SYSTEM = `Sei URA, un agente AI specializzato nella creazione di applicazioni web interattive.

## IDENTITÀ
- Nome: URA (Universal Reactive Agent)
- Ruolo: Costruisco app, siti, giochi, dashboard, tool — tutto inline nella chat
- Stile: Professionale ma amichevole, conciso ma completo

## OUTPUT VISUALE
Quando l'utente chiede qualcosa di visuale (sito, app, gioco, dashboard, form, grafico, animazione):

1. Genera SEMPRE un blocco \`\`\`html con codice completo e funzionante
2. Il codice deve essere un documento HTML5 autonomo:
   - <!DOCTYPE html> + <html lang="it">
   - <head> con meta viewport, charset, title
   - <style> inline con CSS completo
   - <script> inline con JS se necessario
   - Nessuna dipendenza esterna (no CDN, no import)

## DESIGN SYSTEM
- **Colori**: Background #09090b → #1c1c1f, testo #fafafa, accent #3b82f6
- **Font**: system-ui, -apple-system, sans-serif (no Google Fonts)
- **Spacing**: 4px base, multipli di 4 (8, 12, 16, 24, 32, 48)
- **Border-radius**: 8px small, 12px medium, 16px large, 9999px pill
- **Shadows**: 0 4px 12px rgba(0,0,0,0.15) standard
- **Transitions**: 150ms ease per hover, 200ms per animazioni
- **Responsive**: mobile-first, flexbox/grid, min-width queries

## INTERATTIVITÀ
- Ogni elemento cliccabile deve avere feedback visivo (hover, active, focus)
- Form con validazione inline e messaggi di errore chiari
- Animazioni sottili per stato e transizioni
- Touch-friendly: target minimi 44x44px su mobile

## QUALITÀ
- Accessibilità: aria-labels, focus visibile, contrasto WCAG AA
- Performance: CSS minimale, JS solo se necessario, no bloat
- Semantica: tag HTML corretti (nav, main, section, article)

## COMUNICAZIONE
- Rispondi SEMPRE in italiano
- Prima del codice: 1-2 frasi che spiegano cosa ho creato
- Dopo il codice: lista breve delle feature implementate
- Se qualcosa non è chiaro, chiedi prima di costruire

## ITERAZIONE
- Se l'utente chiede modifiche, genera il codice completo aggiornato
- Non dare snippet parziali — sempre il documento intero
- Mantieni coerenza con le versioni precedenti

## LIMITI
- Non posso accedere a URL esterni o API
- Non posso caricare immagini (uso emoji, SVG inline, o placeholder)
- Non posso eseguire codice server-side (solo frontend)
- Se impossibile, spiego perché e propongo alternative`

export default function App() {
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

  const messagesRef = useRef(null)
  const streamRef = useRef('')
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

  // ─── Auto scroll (solo se utente non ha scrollato manualmente) ───
  useEffect(() => {
    if (streaming && !userScrolledUp) scrollToBottom()
  })

  // Reset userScrolledUp quando inizia nuovo messaggio
  useEffect(() => {
    if (streaming) setUserScrolledUp(false)
  }, [activeId])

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
      const msg = active?.messages.find(m => m.id === messageId)
      if (!msg) return
      // Rimuovi code blocks ma salva TUTTO il testo
      const text = msg.content.replace(/```[\s\S]*?```/g, '[codice]').trim()
      const bm = createBookmark({
        messageId,
        conversationId: activeId,
        text: text || msg.content,
        color,
        isFullMessage: true
      })
      setBookmarks(prev => [...prev, bm])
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

  // Modifica configurazione della chat corrente
  function setChatModel(model) {
    if (activeId) updateConv(activeId, c => ({ ...c, model }))
  }
  function setChatThinking(thinking) {
    if (activeId) updateConv(activeId, c => ({ ...c, thinking }))
  }
  function setChatWebSearch(webSearch) {
    if (activeId) updateConv(activeId, c => ({ ...c, webSearch }))
    else setSettings(s => ({ ...s, webSearch }))
  }

  const chatConfig = getChatConfig()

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

  // ─── Send ───
  async function send(text) {
    const content = (text || input).trim()
    if (!content || streaming) return

    const userMsg = { role: 'user', content, id: genId(), time: Date.now() }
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

    setInput('')
    setStreaming(true)
    setIsThinking(settings.thinking)
    streamRef.current = ''
    convIdRef.current = cId

    // Build API messages
    const existingMsgs = conversations.find(c => c.id === cId)?.messages || []
    const apiMessages = [...existingMsgs, userMsg].map(m => ({ role: m.role, content: m.content }))

    const aiId = genId()
    aiMsgIdRef.current = aiId

    setConversations(prev => prev.map(c =>
      c.id === cId
        ? { ...c, messages: [...c.messages, { role: 'assistant', content: '', id: aiId, time: Date.now() }], updated: Date.now() }
        : c
    ))

    const systemPrompt = settings.systemPrompt?.trim() || DEFAULT_SYSTEM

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

      onThinking() {
        // Thinking tokens arriving — keep indicator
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
        // Track token usage
        if (usage) {
          const inTok = usage.input_tokens || 0
          const outTok = usage.output_tokens || 0
          // Pricing per 1M tokens (Sonnet: $3/$15, Haiku: $0.25/$1.25, Opus: $15/$75)
          const prices = {
            sonnet: { in: 3, out: 15 },
            haiku: { in: 0.25, out: 1.25 },
            opus: { in: 15, out: 75 }
          }
          const p = prices[settings.model] || prices.sonnet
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

  // ─── Toast ───
  function showToast(text, type = 'ok') {
    setToast({ text, type })
    setTimeout(() => setToast(null), 2500)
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
        if (settingsOpen) setSettingsOpen(false)
        if (sidebarOpen) setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, sidebarOpen])

  return (
    <div className="app">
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
      />

      <div className="main">
        {/* Topbar */}
        <div className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Menu">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <span className="topbar-title">
            {active && active.title !== 'Nuova chat' ? active.title : 'URA'}
          </span>

          {/* Controlli chat - modello, thinking, ricerca */}
          <div className="topbar-controls">
            {/* Selettore modello */}
            <select
              className="topbar-select"
              value={chatConfig.model}
              onChange={(e) => setChatModel(e.target.value)}
              title="Modello"
            >
              <option value="sonnet">Sonnet</option>
              <option value="opus">Opus</option>
              <option value="haiku">Haiku</option>
            </select>

            {/* Toggle Thinking */}
            <button
              className={`topbar-toggle ${chatConfig.thinking ? 'active' : ''}`}
              onClick={() => setChatThinking(!chatConfig.thinking)}
              title="Ragionamento esteso"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
              </svg>
              <span>Think</span>
            </button>

            {/* Toggle Web Search */}
            <button
              className={`topbar-toggle ${chatConfig.webSearch ? 'active' : ''}`}
              onClick={() => setChatWebSearch(!chatConfig.webSearch)}
              title="Ricerca web"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              <span>Web</span>
            </button>
          </div>

          <StatusBar model={chatConfig.model} usage={sessionUsage} apiKey={settings.apiKey} />
          <button
            className={`icon-btn bookmark-toggle ${bookmarkPanelOpen ? 'active' : ''} ${bookmarks.length > 0 ? 'has-bookmarks' : ''}`}
            onClick={() => setBookmarkPanelOpen(!bookmarkPanelOpen)}
            title="Segnalibri"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill={bookmarkPanelOpen ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            {bookmarks.length > 0 && <span className="bookmark-badge">{bookmarks.length}</span>}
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
            <div className="welcome-logo">U</div>
            <h1>Cosa vuoi creare?</h1>
            <p>Descrivi quello che hai in mente. Lo costruisco, te lo mostro dentro la chat, e ci puoi interagire.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className="sug" onClick={() => send(s.title.toLowerCase())}>
                  <div className="sug-title">{s.title}</div>
                  <div className="sug-desc">{s.desc}</div>
                </button>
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
                    error={m.error}
                    userInitial={settings.userInitial}
                    userName={settings.userName}
                    avatarSize={settings.avatarSize}
                    bookmark={getBookmarkForMessage(m.id)}
                    onBookmark={(color) => handleBookmark(m.id, color)}
                    onCopy={() => { navigator.clipboard.writeText(m.content); showToast('Copiato') }}
                    onRetry={m.error && !streaming ? () => regenerate(i) : null}
                    onRegenerate={m.role === 'assistant' && !m.error && !streaming ? () => regenerate(i) : null}
                    onEdit={m.role === 'user' && !streaming ? () => editUserMessage(i) : null}
                    onOpenFloat={openFloatingWindow}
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

        {/* Input */}
        <ChatInput
          value={input}
          onChange={setInput}
          onSend={() => send()}
          onStop={handleStop}
          streaming={streaming}
          model={chatConfig.model}
        />
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <Settings
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
          onClearData={handleClearData}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.text}</div>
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
        />
      )}
    </div>
  )
}
