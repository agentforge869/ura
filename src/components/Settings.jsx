/**
 * URA Settings v2 — Impostazioni complete
 * Design migliorato con animazioni fluide.
 */

import { useState, useEffect, useRef } from 'react'
import { exportData, clearAllData } from '../lib/store'

// Modelli disponibili con descrizioni
const MODELS = [
  { id: 'opus', name: 'Opus 4.6', desc: 'Massima qualità e ragionamento', group: 'opus' },
  { id: 'opus-4.5', name: 'Opus 4.5', desc: 'Alta qualità stabile', group: 'opus' },
  { id: 'sonnet', name: 'Sonnet 4.6', desc: 'Bilanciato qualità/velocità', group: 'sonnet' },
  { id: 'haiku', name: 'Haiku 4.5', desc: 'Veloce ed economico', group: 'haiku' },
  { id: 'haiku-3', name: 'Haiku 3', desc: 'Ultra veloce', group: 'haiku' },
]

// Limiti thinking per modello
const THINKING_LIMITS = {
  'opus': 128000,
  'opus-4.5': 128000,
  'sonnet': 64000,
  'haiku': 32000,
  'haiku-3': 16000
}

// Tutti i temi disponibili
const THEMES = [
  { id: 'dark', name: 'Notte', icon: '🌑', desc: 'Tema scuro classico' },
  { id: 'light', name: 'Giorno', icon: '☀️', desc: 'Tema chiaro classico' },
  { id: 'ocean', name: 'Oceano', icon: '🌊', desc: 'Profondità marine' },
  { id: 'lava', name: 'Lava', icon: '🌋', desc: 'Calore vulcanico' },
  { id: 'mountain', name: 'Montagna', icon: '🏔️', desc: 'Roccia e natura' },
  { id: 'snow', name: 'Neve', icon: '❄️', desc: 'Freddo cristallino' },
  { id: 'night', name: 'Notte Fonda', icon: '🌙', desc: 'Buio profondo' },
  { id: 'stellar', name: 'Stellato', icon: '✨', desc: 'Cosmo e stelle' },
  { id: 'sunrise', name: 'Alba', icon: '🌅', desc: 'Caldo dorato' },
  { id: 'forest', name: 'Foresta', icon: '🌲', desc: 'Verde natura' },
  { id: 'sakura', name: 'Sakura', icon: '🌸', desc: 'Rosa delicato' },
  { id: 'carbon', name: 'Carbone', icon: '🖤', desc: 'Nero assoluto' },
]

export default function Settings({ settings, onChange, onClose, onClearData, onShowOnboarding, triggerRef }) {
  const [confirmClear, setConfirmClear] = useState(false)
  const [activeSection, setActiveSection] = useState('account')
  const [exportSuccess, setExportSuccess] = useState(false)
  const [closing, setClosing] = useState(false)
  const [previewTheme, setPreviewTheme] = useState(null) // Per preview tema al hover
  const [suckTarget, setSuckTarget] = useState(null) // Per animazione suck-in
  const modalRef = useRef(null)

  // Calcola posizione trigger per suck-in
  useEffect(() => {
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
  }, [triggerRef])

  // Applica preview tema temporaneo
  useEffect(() => {
    if (previewTheme) {
      document.documentElement.setAttribute('data-theme', previewTheme)
    } else {
      document.documentElement.setAttribute('data-theme', settings.theme)
    }
  }, [previewTheme, settings.theme])

  // Chiusura con animazione suck-in
  function handleClose() {
    // Aggiorna posizione trigger prima di chiudere
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
    setClosing(true)
    setTimeout(() => {
      setClosing(false)
      onClose()
    }, 350)
  }

  // Reset confirm on close
  useEffect(() => {
    setConfirmClear(false)
    setExportSuccess(false)
    setClosing(false)
  }, [])

  // Focus trap
  useEffect(() => {
    modalRef.current?.focus()
  }, [])

  function set(key, val) {
    onChange({ ...settings, [key]: val })
  }

  function handleExport() {
    const data = exportData()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ura-export-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setExportSuccess(true)
    setTimeout(() => setExportSuccess(false), 2000)
  }

  function handleClear() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearAllData()
    onClearData()
    onClose()
  }

  // Calcola limite thinking per modello corrente
  const currentModelLimit = THINKING_LIMITS[settings.model] || 32000
  const thinkingPercentage = Math.round((settings.thinkingBudget / currentModelLimit) * 100)

  const sections = [
    { id: 'account', icon: 'shield', label: 'Account' },
    { id: 'profile', icon: 'user', label: 'Profilo' },
    { id: 'appearance', icon: 'palette', label: 'Aspetto' },
    { id: 'model', icon: 'cpu', label: 'Modello' },
    { id: 'api', icon: 'key', label: 'API' },
    { id: 'system', icon: 'code', label: 'Sistema' },
    { id: 'data', icon: 'database', label: 'Dati' },
  ]

  const suckStyle = closing && suckTarget ? {
    '--suck-x': `${suckTarget.x}px`,
    '--suck-y': `${suckTarget.y}px`,
  } : {}

  return (
    <div className={`settings-overlay ${closing ? 'closing' : ''}`} onClick={handleClose}>
      <div
        className={`settings-modal ${closing ? 'closing' : ''}`}
        onClick={e => e.stopPropagation()}
        ref={modalRef}
        tabIndex={-1}
        style={suckStyle}
      >
        {/* Header */}
        <div className="settings-header">
          <h2>Impostazioni</h2>
          <button className="settings-close" onClick={handleClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="settings-layout">
          {/* Sidebar */}
          <nav className="settings-nav">
            {sections.map(sec => (
              <button
                key={sec.id}
                className={`settings-nav-item ${activeSection === sec.id ? 'active' : ''}`}
                onClick={() => setActiveSection(sec.id)}
              >
                <SettingsIcon name={sec.icon} />
                <span>{sec.label}</span>
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="settings-content">
            {/* Account */}
            {activeSection === 'account' && (
              <div className="settings-section" key="account">
                <h3>Account</h3>
                <p className="settings-section-desc">Gestisci il tuo account e abbonamento</p>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Piano attuale</div>
                    <div className="setting-desc">Il tuo abbonamento URA</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="settings-tier-badge" style={{ background: 'var(--accent-s)', color: 'var(--accent)', padding: '4px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
                      Free
                    </span>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Messaggi oggi</div>
                    <div className="setting-desc">Limite giornaliero del piano Free</div>
                  </div>
                  <span style={{ color: 'var(--fg-2)', fontSize: '13px' }}>0 / 20</span>
                </div>

                <div style={{ padding: '16px', background: 'linear-gradient(135deg, var(--accent-s), rgba(124,58,237,0.08))', borderRadius: '12px', marginTop: '8px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '4px', fontSize: '14px' }}>Passa a Pro</div>
                  <div style={{ fontSize: '12px', color: 'var(--fg-3)', marginBottom: '12px' }}>500 messaggi/giorno, tutti i modelli, thinking mode e molto altro</div>
                  <button style={{
                    background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
                    color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '999px',
                    fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                  }}>
                    Upgrade a Pro — €9.99/mese
                  </button>
                </div>
              </div>
            )}

            {/* Profile */}
            {activeSection === 'profile' && (
              <div className="settings-section" key="profile">
                <h3>Profilo</h3>
                <p className="settings-section-desc">Personalizza come appari nelle conversazioni</p>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Il tuo nome</div>
                    <div className="setting-desc">Mostrato sopra i tuoi messaggi</div>
                  </div>
                  <input
                    type="text"
                    className="setting-input"
                    value={settings.userName || ''}
                    onChange={e => set('userName', e.target.value)}
                    placeholder="Es: Mario"
                  />
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Iniziale avatar</div>
                    <div className="setting-desc">Una o due lettere per il tuo avatar</div>
                  </div>
                  <input
                    type="text"
                    className="setting-input setting-input-small"
                    value={settings.userInitial || 'U'}
                    onChange={e => set('userInitial', e.target.value.slice(0, 2).toUpperCase())}
                    placeholder="U"
                    maxLength={2}
                  />
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Avatar grande</div>
                    <div className="setting-desc">Aumenta la dimensione dell'avatar</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.avatarSize === 'large' ? 'on' : ''}`}
                    onClick={() => set('avatarSize', settings.avatarSize === 'large' ? 'normal' : 'large')}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>
              </div>
            )}

            {/* Appearance */}
            {activeSection === 'appearance' && (
              <div className="settings-section" key="appearance">
                <h3>Aspetto</h3>
                <p className="settings-section-desc">Personalizza l'interfaccia</p>

                <div className="setting-row setting-row-vertical">
                  <div className="setting-info">
                    <div className="setting-label">Tema</div>
                    <div className="setting-desc">
                      {previewTheme
                        ? THEMES.find(t => t.id === previewTheme)?.desc
                        : THEMES.find(t => t.id === settings.theme)?.desc || 'Scegli un tema'}
                    </div>
                  </div>
                  <div className="theme-grid">
                    {THEMES.map(theme => (
                      <button
                        key={theme.id}
                        className={`theme-grid-item ${settings.theme === theme.id ? 'active' : ''} ${previewTheme === theme.id ? 'previewing' : ''}`}
                        onClick={() => { set('theme', theme.id); setPreviewTheme(null) }}
                        onMouseEnter={() => setPreviewTheme(theme.id)}
                        onMouseLeave={() => setPreviewTheme(null)}
                      >
                        <span className="theme-grid-icon">{theme.icon}</span>
                        <span className="theme-grid-name">{theme.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="setting-row setting-row-vertical">
                  <div className="setting-label-row">
                    <span>Dimensione testo</span>
                    <span className="setting-value">{settings.fontSize || 14}px</span>
                  </div>
                  <input
                    type="range"
                    className="setting-slider"
                    min="12"
                    max="18"
                    step="1"
                    value={settings.fontSize || 14}
                    onChange={e => set('fontSize', +e.target.value)}
                  />
                  <div className="setting-slider-labels">
                    <span>Piccolo</span>
                    <span>Grande</span>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Animazioni</div>
                    <div className="setting-desc">Disabilita per un'esperienza più veloce</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.animations !== false ? 'on' : ''}`}
                    onClick={() => set('animations', settings.animations === false ? true : false)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Modalita compatta</div>
                    <div className="setting-desc">Messaggi piu ravvicinati</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.compactMode ? 'on' : ''}`}
                    onClick={() => set('compactMode', !settings.compactMode)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Mostra timestamp</div>
                    <div className="setting-desc">Visualizza l'ora dei messaggi</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.showTimestamp ? 'on' : ''}`}
                    onClick={() => set('showTimestamp', !settings.showTimestamp)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>
              </div>
            )}

            {/* Model */}
            {activeSection === 'model' && (
              <div className="settings-section" key="model">
                <h3>Modello AI</h3>
                <p className="settings-section-desc">Configura il modello e le opzioni di ragionamento</p>

                <div className="setting-row setting-row-vertical">
                  <div className="setting-label">Modello predefinito</div>
                  <div className="model-grid">
                    {MODELS.map(m => (
                      <button
                        key={m.id}
                        className={`model-option ${settings.model === m.id ? 'active' : ''}`}
                        onClick={() => set('model', m.id)}
                      >
                        <span className="model-name">{m.name}</span>
                        <span className="model-desc">{m.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Ragionamento esteso</div>
                    <div className="setting-desc">Permette al modello di pensare prima di rispondere</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.thinking ? 'on' : ''}`}
                    onClick={() => set('thinking', !settings.thinking)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>

                {settings.thinking && (
                  <div className="setting-row setting-row-vertical">
                    <div className="setting-label-row">
                      <span>Budget ragionamento</span>
                      <span className="setting-value">{(settings.thinkingBudget / 1000).toFixed(0)}K ({thinkingPercentage}%)</span>
                    </div>
                    <input
                      type="range"
                      className="setting-slider"
                      min="4000"
                      max={currentModelLimit}
                      step="1000"
                      value={settings.thinkingBudget}
                      onChange={e => set('thinkingBudget', +e.target.value)}
                    />
                    <div className="setting-slider-labels">
                      <span>4K</span>
                      <span>{(currentModelLimit / 1000)}K max</span>
                    </div>
                  </div>
                )}

                <div className="setting-row setting-row-vertical">
                  <div className="setting-label-row">
                    <span>Token massimi risposta</span>
                    <span className="setting-value">{(settings.maxTokens / 1024).toFixed(0)}K</span>
                  </div>
                  <input
                    type="range"
                    className="setting-slider"
                    min="1024"
                    max="65536"
                    step="1024"
                    value={settings.maxTokens}
                    onChange={e => set('maxTokens', +e.target.value)}
                  />
                  <div className="setting-slider-labels">
                    <span>1K</span>
                    <span>64K max</span>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Ricerca web</div>
                    <div className="setting-desc">Permette al modello di cercare informazioni online in tempo reale</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.webSearch ? 'on' : ''}`}
                    onClick={() => set('webSearch', !settings.webSearch)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>
              </div>
            )}

            {/* API */}
            {activeSection === 'api' && (
              <div className="settings-section" key="api">
                <h3>Chiave API</h3>
                <p className="settings-section-desc">Connetti la tua chiave per accesso diretto ai modelli</p>

                <div className="setting-row setting-row-vertical">
                  <div className="setting-label">API Key</div>
                  <div className="setting-desc" style={{ marginBottom: 'var(--sp-2)' }}>
                    Inserisci la tua chiave per sbloccare accesso illimitato ai modelli AI
                  </div>
                  <input
                    type="password"
                    className="setting-input setting-input-full"
                    value={settings.apiKey || ''}
                    onChange={e => set('apiKey', e.target.value)}
                    placeholder="sk-..."
                  />
                  {settings.apiKey && (
                    <div className="setting-success">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      Chiave configurata — accesso diretto ai modelli attivo
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* System */}
            {activeSection === 'system' && (
              <div className="settings-section" key="system">
                <h3>Sistema</h3>
                <p className="settings-section-desc">Personalizza il comportamento dell'agente</p>

                <div className="setting-row setting-row-vertical">
                  <div className="setting-label">System Prompt</div>
                  <div className="setting-desc" style={{ marginBottom: 'var(--sp-2)' }}>
                    Lascia vuoto per usare il prompt predefinito di URA
                  </div>
                  <textarea
                    className="setting-textarea"
                    value={settings.systemPrompt}
                    onChange={e => set('systemPrompt', e.target.value)}
                    placeholder="Es: Rispondi sempre in italiano. Genera codice moderno con TypeScript..."
                    rows={6}
                  />
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Invia con Enter</div>
                    <div className="setting-desc">Shift+Enter per nuova riga</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.sendOnEnter !== false ? 'on' : ''}`}
                    onClick={() => set('sendOnEnter', settings.sendOnEnter === false ? true : false)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Conferma cancellazione</div>
                    <div className="setting-desc">Chiedi conferma prima di eliminare chat</div>
                  </div>
                  <button
                    className={`setting-toggle ${settings.confirmDelete !== false ? 'on' : ''}`}
                    onClick={() => set('confirmDelete', settings.confirmDelete === false ? true : false)}
                  >
                    <span className="setting-toggle-knob" />
                  </button>
                </div>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Rivedi il tutorial</div>
                    <div className="setting-desc">Scopri tutte le funzioni di URA</div>
                  </div>
                  <button
                    className="setting-btn"
                    onClick={() => { onShowOnboarding?.(); handleClose() }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                      <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                    Tutorial
                  </button>
                </div>

                {/* Keyboard shortcuts */}
                <div className="setting-row setting-row-vertical">
                  <div className="setting-label">Scorciatoie da tastiera</div>
                  <div className="shortcuts-grid">
                    <div className="shortcut-item"><kbd>Ctrl</kbd> + <kbd>N</kbd><span>Nuova chat</span></div>
                    <div className="shortcut-item"><kbd>Ctrl</kbd> + <kbd>K</kbd><span>Ricerca</span></div>
                    <div className="shortcut-item"><kbd>Ctrl</kbd> + <kbd>,</kbd><span>Impostazioni</span></div>
                    <div className="shortcut-item"><kbd>Esc</kbd><span>Chiudi pannelli</span></div>
                    <div className="shortcut-item"><kbd>Ctrl</kbd> + <kbd>Enter</kbd><span>Invia</span></div>
                    <div className="shortcut-item"><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd><span>Copia codice</span></div>
                  </div>
                </div>
              </div>
            )}

            {/* Data */}
            {activeSection === 'data' && (
              <div className="settings-section" key="data">
                <h3>Gestione dati</h3>
                <p className="settings-section-desc">Esporta o elimina i tuoi dati</p>

                <div className="setting-row">
                  <div className="setting-info">
                    <div className="setting-label">Esporta conversazioni</div>
                    <div className="setting-desc">Scarica tutto come file JSON</div>
                  </div>
                  <button
                    className={`setting-btn ${exportSuccess ? 'success' : ''}`}
                    onClick={handleExport}
                  >
                    {exportSuccess ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                        Esportato!
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Esporta
                      </>
                    )}
                  </button>
                </div>

                <div className="setting-row setting-row-danger">
                  <div className="setting-info">
                    <div className="setting-label">Cancella tutto</div>
                    <div className="setting-desc">Rimuove tutte le chat, progetti e impostazioni</div>
                  </div>
                  <button
                    className={`setting-btn-danger ${confirmClear ? 'confirming' : ''}`}
                    onClick={handleClear}
                  >
                    {confirmClear ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                        </svg>
                        Conferma eliminazione
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                        Cancella tutto
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Icon component
function SettingsIcon({ name }) {
  const icons = {
    user: <><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></>,
    palette: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></>,
    cpu: <><rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></>,
    key: <><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></>,
    code: <><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></>,
    database: <><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  )
}
