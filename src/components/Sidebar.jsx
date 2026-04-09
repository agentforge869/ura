import { useState, useRef, useEffect } from 'react'
import { groupConversations } from '../lib/store'
import { canUseModel, canUseFeature } from '../lib/auth'

const MODELS = [
  { id: 'opus', name: 'Opus 4.6', desc: 'Massima qualità', icon: '🔮', badge: 'Nuovo' },
  { id: 'opus-4.5', name: 'Opus 4.5', desc: 'Alta qualità stabile', icon: '🔮' },
  { id: 'sonnet', name: 'Sonnet 4.6', desc: 'Bilanciato', icon: '⚡', badge: 'Nuovo' },
  { id: 'haiku', name: 'Haiku 4.5', desc: 'Veloce', icon: '🚀' },
  { id: 'haiku-3', name: 'Haiku 3', desc: 'Ultra veloce', icon: '🚀', badge: 'Legacy' },
]

const THEMES = [
  { id: 'dark', name: 'Notte', icon: '🌑' },
  { id: 'light', name: 'Giorno', icon: '☀️' },
  { id: 'ocean', name: 'Oceano', icon: '🌊' },
  { id: 'lava', name: 'Lava', icon: '🌋' },
  { id: 'mountain', name: 'Montagna', icon: '🏔️' },
  { id: 'snow', name: 'Neve', icon: '❄️' },
  { id: 'night', name: 'Notte Fonda', icon: '🌙' },
  { id: 'stellar', name: 'Stellato', icon: '✨' },
  { id: 'sunrise', name: 'Alba', icon: '🌅' },
  { id: 'forest', name: 'Foresta', icon: '🌲' },
  { id: 'sakura', name: 'Sakura', icon: '🌸' },
  { id: 'carbon', name: 'Carbone', icon: '🖤' },
]

const GROUP_LABELS = { today: 'Oggi', yesterday: 'Ieri', week: 'Ultimi 7 giorni', older: 'Precedenti' }

export default function Sidebar({
  conversations, activeId, onSelect, onNew, onDelete, onRename,
  settings, onSettingsChange, onSettingsOpen, open, onClose,
  collapsed, onToggleCollapse,
  chatConfig, onChatModelChange, onChatThinkingChange, onChatWebSearchChange,
  onThemePanelOpen, themeTriggerRef, settingsTriggerRef,
  userSession, userTier, currentUser, onLogout, onUpgrade
}) {
  const [search, setSearch] = useState('')
  const [modelOpen, setModelOpen] = useState(false)
  const [chatModelOpen, setChatModelOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')
  const renameRef = useRef(null)
  const modelRef = useRef(null)
  const chatModelRef = useRef(null)

  // Close model dropdowns on outside click
  useEffect(() => {
    if (!modelOpen && !chatModelOpen) return
    const handler = (e) => {
      if (modelOpen && modelRef.current && !modelRef.current.contains(e.target)) setModelOpen(false)
      if (chatModelOpen && chatModelRef.current && !chatModelRef.current.contains(e.target)) setChatModelOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [modelOpen, chatModelOpen])

  // Focus rename input
  useEffect(() => { if (editingId) renameRef.current?.focus() }, [editingId])

  const filtered = search
    ? conversations.filter(c => c.title.toLowerCase().includes(search.toLowerCase()))
    : conversations

  const groups = groupConversations(filtered)
  const currentModel = MODELS.find(m => m.id === settings.model) || MODELS[0]

  function startRename(c) {
    setEditingId(c.id)
    setEditValue(c.title)
  }

  function commitRename() {
    if (editingId && editValue.trim()) {
      onRename(editingId, editValue.trim())
    }
    setEditingId(null)
  }

  function renderGroup(key, items) {
    if (!items.length) return null
    return (
      <div key={key}>
        <div className="conv-group-label">{GROUP_LABELS[key]}</div>
        {items.map(c => (
          <div key={c.id} className={`conv-item ${c.id === activeId ? 'active' : ''}`}>
            {editingId === c.id ? (
              <input
                ref={renameRef}
                className="conv-rename"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onBlur={commitRename}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditingId(null) }}
              />
            ) : (
              <button className="conv-title" onClick={() => { onSelect(c.id); onClose() }} style={{ background: 'none', border: 'none', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0, font: 'inherit' }}>
                {c.title}
              </button>
            )}
            <div className="conv-actions">
              <button className="conv-action" onClick={() => startRename(c)} title="Rinomina">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              </button>
              <button className="conv-action danger" onClick={() => onDelete(c.id)} title="Elimina">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        {/* Toggle collapse button */}
        <button
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          data-tooltip={collapsed ? 'Espandi' : 'Comprimi'}
          data-tooltip-pos="right"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {collapsed
              ? <><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></>
              : <><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>
            }
          </svg>
        </button>

        <div className="sidebar-head">
          <button className="new-chat-btn" onClick={() => { onNew(); onClose() }} title="Nuova chat">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            {!collapsed && <span>Nuova chat</span>}
          </button>
          {!collapsed && (
            <div className="search-box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cerca chat..." />
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="conv-list">
            {filtered.length === 0 ? (
              <div style={{ padding: 'var(--sp-8) var(--sp-4)', textAlign: 'center', color: 'var(--fg-4)', fontSize: 'var(--text-xs)' }}>
                {search ? 'Nessun risultato' : 'Nessuna chat'}
              </div>
            ) : (
              ['today', 'yesterday', 'week', 'older'].map(k => renderGroup(k, groups[k]))
            )}
          </div>
        )}

        <div className="sidebar-foot">
          {/* Controlli chat corrente (solo quando aperta) */}
          {!collapsed && chatConfig && (
            <div className="sidebar-chat-controls">
              <span className="sidebar-chat-label">Chat attiva:</span>
              <div className="sidebar-chat-row">
                {/* Custom model dropdown */}
                <div className="sidebar-model-dropdown" ref={chatModelRef}>
                  <button
                    className={`sidebar-model-trigger ${chatModelOpen ? 'open' : ''}`}
                    onClick={() => setChatModelOpen(!chatModelOpen)}
                  >
                    <span className="sidebar-model-icon">
                      {MODELS.find(m => m.id === chatConfig.model)?.icon || '🤖'}
                    </span>
                    <span className="sidebar-model-name">
                      {MODELS.find(m => m.id === chatConfig.model)?.name || chatConfig.model}
                    </span>
                    <svg className="sidebar-model-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {chatModelOpen && (
                    <div className="sidebar-model-menu">
                      {MODELS.map(m => {
                        const locked = !canUseModel(currentUser, m.id)
                        return (
                          <button
                            key={m.id}
                            className={`sidebar-model-item ${chatConfig.model === m.id ? 'active' : ''} ${locked ? 'locked' : ''}`}
                            onClick={() => {
                              if (locked) { onUpgrade?.(); setChatModelOpen(false); return }
                              onChatModelChange?.(m.id); setChatModelOpen(false)
                            }}
                            disabled={locked}
                          >
                            <span className="sidebar-model-item-icon">{m.icon}</span>
                            <div className="sidebar-model-item-info">
                              <span className="sidebar-model-item-name">{m.name}</span>
                              {m.badge && (
                                <span className={`sidebar-model-item-badge ${m.badge === 'Nuovo' ? 'new' : 'legacy'}`}>
                                  {m.badge}
                                </span>
                              )}
                            </div>
                            {locked ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{opacity:0.4}}>
                                <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                              </svg>
                            ) : chatConfig.model === m.id ? (
                              <svg className="sidebar-model-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12"/>
                              </svg>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                <button
                  className={`sidebar-toggle ${chatConfig.thinking ? 'active' : ''} ${!canUseFeature(currentUser, 'thinking') ? 'locked' : ''}`}
                  onClick={() => {
                    if (!canUseFeature(currentUser, 'thinking')) { onUpgrade?.(); return }
                    onChatThinkingChange?.(!chatConfig.thinking)
                  }}
                  disabled={!canUseFeature(currentUser, 'thinking')}
                  data-tooltip={!canUseFeature(currentUser, 'thinking') ? 'Upgrade per thinking' : chatConfig.thinking ? 'Disattiva ragionamento' : 'Attiva ragionamento'}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                  </svg>
                </button>
                <button
                  className={`sidebar-toggle ${chatConfig.webSearch ? 'active' : ''} ${!canUseFeature(currentUser, 'webSearch') ? 'locked' : ''}`}
                  onClick={() => {
                    if (!canUseFeature(currentUser, 'webSearch')) { onUpgrade?.(); return }
                    onChatWebSearchChange?.(!chatConfig.webSearch)
                  }}
                  disabled={!canUseFeature(currentUser, 'webSearch')}
                  data-tooltip={!canUseFeature(currentUser, 'webSearch') ? 'Upgrade per ricerca web' : chatConfig.webSearch ? 'Disattiva ricerca web' : 'Attiva ricerca web'}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </button>
              </div>
            </div>
          )}

          <div className="sidebar-row sidebar-footer-row">
            {/* Selettore modello default migliorato */}
            <div className="default-model-picker" ref={modelRef}>
              {!collapsed ? (
                <button className={`default-model-btn ${modelOpen ? 'open' : ''}`} onClick={() => setModelOpen(!modelOpen)}>
                  <span className="default-model-icon">{currentModel.icon}</span>
                  <div className="default-model-info">
                    <span className="default-model-label">Default</span>
                    <span className="default-model-name">{currentModel.name}</span>
                  </div>
                  <svg className="default-model-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
              ) : (
                <button className="icon-btn" onClick={() => setModelOpen(!modelOpen)} title={currentModel.name}>
                  <span className="default-model-icon-small">{currentModel.icon}</span>
                </button>
              )}
              {modelOpen && (
                <div className="default-model-menu">
                  <div className="default-model-header">Modello predefinito</div>
                  {MODELS.map(m => {
                    const locked = !canUseModel(currentUser, m.id)
                    return (
                      <button
                        key={m.id}
                        className={`default-model-item ${m.id === settings.model ? 'active' : ''} ${locked ? 'locked' : ''}`}
                        onClick={() => {
                          if (locked) { onUpgrade?.(); setModelOpen(false); return }
                          onSettingsChange({ ...settings, model: m.id }); setModelOpen(false)
                        }}
                        disabled={locked}
                      >
                        <span className="dm-item-icon">{m.icon}</span>
                        <div className="dm-item-info">
                          <span className="dm-item-name">{m.name}</span>
                          <span className="dm-item-desc">{locked ? 'Upgrade per sbloccare' : m.desc}</span>
                        </div>
                        {locked ? (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{opacity:0.4}}>
                            <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                          </svg>
                        ) : (
                          <>
                            {m.badge && <span className={`dm-item-badge ${m.badge === 'Nuovo' ? 'new' : 'legacy'}`}>{m.badge}</span>}
                            {m.id === settings.model && (
                              <svg className="dm-item-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12"/>
                              </svg>
                            )}
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Theme button - apre pannello temi flottante */}
            <button
              ref={themeTriggerRef}
              className="theme-btn"
              onClick={onThemePanelOpen}
              data-tooltip="Temi"
            >
              <span className="theme-btn-icon">{THEMES.find(t => t.id === settings.theme)?.icon || '🌑'}</span>
            </button>

            <button ref={settingsTriggerRef} className="icon-btn" onClick={onSettingsOpen} data-tooltip="Impostazioni">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            </button>
          </div>

          {/* User section */}
          {userSession && !collapsed && (
            <div className="sidebar-user">
              <div className="sidebar-user-avatar">
                {userSession.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">{userSession.displayName || userSession.username}</span>
                <span className={`sidebar-user-tier tier-${userTier || 'free'}`}>
                  {userTier === 'pro' ? '⚡ Pro' : userTier === 'enterprise' ? '🔮 Enterprise' : '🌟 Free'}
                </span>
              </div>
              <div className="sidebar-user-actions">
                {userTier === 'free' && onUpgrade && (
                  <button className="sidebar-upgrade-btn" onClick={onUpgrade} title="Upgrade">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>
                  </button>
                )}
                {onLogout && (
                  <button className="sidebar-logout-btn" onClick={onLogout} title="Esci">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
