import { useState, useRef, useEffect } from 'react'
import { groupConversations } from '../lib/store'

const MODELS = [
  { id: 'sonnet', name: 'Sonnet 4.6', desc: 'Veloce e capace' },
  { id: 'opus', name: 'Opus 4.6', desc: 'Massimo ragionamento' },
  { id: 'haiku', name: 'Haiku 4.5', desc: 'Istantaneo' },
]

const GROUP_LABELS = { today: 'Oggi', yesterday: 'Ieri', week: 'Ultimi 7 giorni', older: 'Precedenti' }

export default function Sidebar({
  conversations, activeId, onSelect, onNew, onDelete, onRename,
  settings, onSettingsChange, onSettingsOpen, open, onClose,
  collapsed, onToggleCollapse,
  chatConfig, onChatModelChange, onChatThinkingChange, onChatWebSearchChange
}) {
  const [search, setSearch] = useState('')
  const [modelOpen, setModelOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')
  const renameRef = useRef(null)
  const modelRef = useRef(null)

  // Close model dropdown on outside click
  useEffect(() => {
    if (!modelOpen) return
    const handler = (e) => { if (modelRef.current && !modelRef.current.contains(e.target)) setModelOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [modelOpen])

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
          title={collapsed ? 'Espandi sidebar' : 'Comprimi sidebar'}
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
                <select
                  className="sidebar-select"
                  value={chatConfig.model}
                  onChange={(e) => onChatModelChange?.(e.target.value)}
                >
                  {MODELS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <button
                  className={`sidebar-toggle ${chatConfig.thinking ? 'active' : ''}`}
                  onClick={() => onChatThinkingChange?.(!chatConfig.thinking)}
                  title="Ragionamento"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                  </svg>
                </button>
                <button
                  className="sidebar-toggle disabled"
                  title="Ricerca web — Prossimamente"
                  disabled
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                  </svg>
                </button>
              </div>
            </div>
          )}

          <div className="sidebar-row" ref={modelRef} style={{ position: 'relative' }}>
            {!collapsed ? (
              <button className="model-chip" onClick={() => setModelOpen(!modelOpen)}>
                <span className="dot" />
                <span>Default: {currentModel.name}</span>
                <span className="chevron">{modelOpen ? '\u25B4' : '\u25BE'}</span>
              </button>
            ) : (
              <button className="icon-btn" onClick={() => setModelOpen(!modelOpen)} title={currentModel.name}>
                <span className="dot" style={{ width: 8, height: 8 }} />
              </button>
            )}
            <button className="icon-btn" onClick={() => onSettingsChange({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })} title="Tema">
              {settings.theme === 'dark'
                ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              }
            </button>
            <button className="icon-btn" onClick={onSettingsOpen} title="Impostazioni">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            </button>

            {modelOpen && (
              <div className="model-dropdown">
                {MODELS.map(m => (
                  <button
                    key={m.id}
                    className={`model-opt ${m.id === settings.model ? 'active' : ''}`}
                    onClick={() => { onSettingsChange({ ...settings, model: m.id }); setModelOpen(false) }}
                  >
                    <span className="model-check">{m.id === settings.model ? '\u2713' : ''}</span>
                    <div>
                      <div>{m.name}</div>
                      <div className="model-opt-desc">{m.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
