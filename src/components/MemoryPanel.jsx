/**
 * URA Memory Panel — Memoria cross-conversazione
 * Gestisce preferenze, fatti, contesto persistenti.
 */

import { useState, useMemo, useEffect } from 'react'
import { MEMORY_TYPES } from '../lib/store'

export default function MemoryPanel({
  open,
  onClose,
  triggerRef,
  memories,
  onCreateMemory,
  onUpdateMemory,
  onDeleteMemory,
  onToggleMemory
}) {
  const [editingMemory, setEditingMemory] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [closing, setClosing] = useState(false)
  const [suckTarget, setSuckTarget] = useState(null)

  // Calcola posizione trigger per suck-in
  useEffect(() => {
    if (triggerRef?.current && open) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
  }, [triggerRef, open])

  // Reset quando si chiude
  useEffect(() => {
    if (!open) {
      setClosing(false)
      setEditingMemory(null)
      setSearchQuery('')
      setFilterType('all')
    }
  }, [open])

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

  // Filtra memorie
  const filteredMemories = useMemo(() => {
    let result = memories
    if (filterType !== 'all') {
      result = result.filter(m => m.type === filterType)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(m => m.content.toLowerCase().includes(q))
    }
    return result.sort((a, b) => b.updated - a.updated)
  }, [memories, filterType, searchQuery])

  // Conta per tipo
  const counts = useMemo(() => {
    const c = { all: memories.length }
    for (const type of Object.keys(MEMORY_TYPES)) {
      c[type] = memories.filter(m => m.type === type).length
    }
    return c
  }, [memories])

  function handleEdit(memory) {
    setEditingMemory(memory)
  }

  function handleDelete(memory) {
    if (confirm(`Eliminare questa memoria?`)) {
      onDeleteMemory(memory.id)
    }
  }

  function handleSave(memory) {
    if (memory.id) {
      onUpdateMemory(memory)
    } else {
      onCreateMemory(memory)
    }
    setEditingMemory(null)
  }

  function formatDate(timestamp) {
    if (!timestamp) return ''
    const d = new Date(timestamp)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return 'Ora'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m fa`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h fa`
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
  }

  if (!open) return null

  const suckStyle = closing && suckTarget ? {
    '--suck-x': `${suckTarget.x}px`,
    '--suck-y': `${suckTarget.y}px`,
  } : {}

  return (
    <>
      {/* Overlay */}
      <div className={`memory-overlay ${closing ? 'closing' : ''}`} onClick={handleClose} />

      {/* Panel */}
      <div className={`memory-panel ${closing ? 'closing' : ''}`} style={suckStyle}>
        {/* Header */}
        <div className="memory-header">
          <div className="memory-header-left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a10 10 0 1 0 10 10H12V2z"/>
              <path d="M12 12L12 2"/>
              <path d="M20.5 7.5L12 12"/>
            </svg>
            <h2>Memoria</h2>
            <span className="memory-count">{memories.length}</span>
          </div>
          <button className="memory-close" onClick={handleClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Description */}
        <div className="memory-desc">
          Ura usa queste informazioni per personalizzare le risposte in tutte le conversazioni.
        </div>

        {/* Toolbar */}
        <div className="memory-toolbar">
          <div className="memory-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Cerca nella memoria..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="memory-new-btn" onClick={() => setEditingMemory({})}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Aggiungi
          </button>
        </div>

        {/* Filter tabs */}
        <div className="memory-filters">
          <button
            className={`memory-filter ${filterType === 'all' ? 'active' : ''}`}
            onClick={() => setFilterType('all')}
          >
            Tutto <span>{counts.all}</span>
          </button>
          {Object.entries(MEMORY_TYPES).map(([type, info]) => (
            <button
              key={type}
              className={`memory-filter ${filterType === type ? 'active' : ''}`}
              onClick={() => setFilterType(type)}
            >
              {info.icon} {info.label} <span>{counts[type]}</span>
            </button>
          ))}
        </div>

        {/* Memory list */}
        <div className="memory-list">
          {filteredMemories.length === 0 ? (
            <div className="memory-empty">
              {searchQuery ? (
                <>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                  </svg>
                  <p>Nessun risultato</p>
                </>
              ) : (
                <>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 2a10 10 0 1 0 10 10H12V2z"/>
                  </svg>
                  <p>Nessuna memoria</p>
                  <span>Aggiungi informazioni che Ura dovrebbe ricordare</span>
                </>
              )}
            </div>
          ) : (
            filteredMemories.map(memory => (
              <div
                key={memory.id}
                className={`memory-card ${!memory.active ? 'inactive' : ''}`}
              >
                <div className="memory-card-top">
                  <span className="memory-type-badge" data-type={memory.type}>
                    {MEMORY_TYPES[memory.type]?.icon} {MEMORY_TYPES[memory.type]?.label}
                  </span>
                  <span className="memory-date">{formatDate(memory.updated)}</span>
                </div>
                <p className="memory-content">{memory.content}</p>
                {memory.source === 'auto' && (
                  <span className="memory-source">Estratta automaticamente</span>
                )}
                <div className="memory-actions">
                  <button
                    className={`memory-toggle ${memory.active ? 'active' : ''}`}
                    onClick={() => onToggleMemory(memory.id)}
                    title={memory.active ? 'Disattiva' : 'Attiva'}
                  >
                    {memory.active ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    )}
                  </button>
                  <button
                    className="memory-action-btn"
                    onClick={() => handleEdit(memory)}
                    title="Modifica"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button
                    className="memory-action-btn memory-action-delete"
                    onClick={() => handleDelete(memory)}
                    title="Elimina"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Info footer */}
        <div className="memory-footer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          Le memorie disattivate non vengono usate nelle risposte
        </div>
      </div>

      {/* Edit Modal */}
      {editingMemory !== null && (
        <MemoryForm
          memory={editingMemory}
          onSave={handleSave}
          onCancel={() => setEditingMemory(null)}
        />
      )}
    </>
  )
}

// Form per creazione/modifica memoria
function MemoryForm({ memory, onSave, onCancel }) {
  const isNew = !memory.id
  const [form, setForm] = useState({
    type: memory.type || 'fact',
    content: memory.content || '',
    active: memory.active !== false
  })

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.content.trim()) return
    onSave({
      ...memory,
      ...form,
      updated: Date.now()
    })
  }

  return (
    <div className="memory-form-overlay" onClick={onCancel}>
      <div className="memory-form" onClick={e => e.stopPropagation()}>
        <div className="memory-form-header">
          <h3>{isNew ? 'Nuova memoria' : 'Modifica memoria'}</h3>
          <button className="memory-form-close" onClick={onCancel}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Type selector */}
          <div className="memory-form-group">
            <label>Tipo</label>
            <div className="memory-type-grid">
              {Object.entries(MEMORY_TYPES).map(([type, info]) => (
                <button
                  key={type}
                  type="button"
                  className={`memory-type-option ${form.type === type ? 'active' : ''}`}
                  onClick={() => setForm(f => ({ ...f, type }))}
                >
                  <span className="memory-type-icon">{info.icon}</span>
                  <span className="memory-type-label">{info.label}</span>
                  <span className="memory-type-desc">{info.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="memory-form-group">
            <label>Contenuto</label>
            <textarea
              placeholder={getPlaceholder(form.type)}
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              rows={4}
              autoFocus
              required
            />
          </div>

          {/* Active toggle */}
          <label className="memory-form-toggle">
            <input
              type="checkbox"
              checked={form.active}
              onChange={e => setForm(f => ({ ...f, active: e.target.checked }))}
            />
            <span>Attiva questa memoria</span>
          </label>

          {/* Actions */}
          <div className="memory-form-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Annulla
            </button>
            <button type="submit" className="btn-primary" disabled={!form.content.trim()}>
              {isNew ? 'Aggiungi' : 'Salva'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function getPlaceholder(type) {
  switch (type) {
    case 'fact': return 'Es: Sono uno sviluppatore frontend, lavoro con React e TypeScript'
    case 'preference': return 'Es: Preferisco risposte concise e codice ben commentato'
    case 'context': return 'Es: Sto lavorando a un progetto e-commerce con Next.js'
    case 'instruction': return 'Es: Usa sempre italiano per le UI, inglese per il codice'
    default: return 'Scrivi qualcosa che Ura dovrebbe ricordare...'
  }
}
