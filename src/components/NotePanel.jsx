/**
 * NotePanel - Gestione note rapide
 * Note collegabili a conversazioni o globali
 */

import { useState, useEffect, useRef } from 'react'
import { NOTE_COLORS } from '../lib/store'

export default function NotePanel({
  open,
  onClose,
  triggerRef,
  notes = [],
  currentConversationId,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onPinToWall
}) {
  const [editingNote, setEditingNote] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterScope, setFilterScope] = useState('all') // 'all', 'chat', 'global'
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
      setEditingNote(null)
      setSearchQuery('')
    }
  }, [open])

  // Chiusura con animazione suck-in
  function handleClose() {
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

  // Filtra note
  const filteredNotes = notes.filter(n => {
    // Filtro scope
    if (filterScope === 'chat' && n.conversationId !== currentConversationId) return false
    if (filterScope === 'global' && n.conversationId !== null) return false

    // Filtro ricerca
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return n.title?.toLowerCase().includes(q) || n.content?.toLowerCase().includes(q)
    }
    return true
  }).sort((a, b) => b.updated - a.updated)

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

  function handleNewNote() {
    const newNote = {
      title: '',
      content: '',
      color: 'yellow',
      conversationId: filterScope === 'chat' ? currentConversationId : null
    }
    setEditingNote(newNote)
  }

  function handleSaveNote(noteData) {
    if (noteData.id) {
      onUpdateNote?.({ ...noteData, updated: Date.now() })
    } else {
      onCreateNote?.(noteData)
    }
    setEditingNote(null)
  }

  function handleDeleteNote(noteId) {
    if (confirm('Eliminare questa nota?')) {
      onDeleteNote?.(noteId)
    }
  }

  if (!open) return null

  const suckStyle = closing && suckTarget ? {
    '--suck-x': `${suckTarget.x}px`,
    '--suck-y': `${suckTarget.y}px`,
  } : {}

  return (
    <>
      {/* Overlay */}
      <div className={`notes-overlay ${closing ? 'closing' : ''}`} onClick={handleClose} />

      {/* Panel */}
      <div className={`notes-panel ${closing ? 'closing' : ''}`} style={suckStyle}>
        {/* Header */}
        <div className="notes-header">
          <div className="notes-header-left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <line x1="10" y1="9" x2="8" y2="9"/>
            </svg>
            <h2>Note</h2>
            <span className="notes-count">{notes.length}</span>
          </div>
          <button className="notes-close" onClick={handleClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Toolbar */}
        <div className="notes-toolbar">
          <div className="notes-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Cerca note..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="notes-new-btn" onClick={handleNewNote}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Nuova
          </button>
        </div>

        {/* Filter tabs */}
        <div className="notes-filters">
          <button
            className={`notes-filter ${filterScope === 'all' ? 'active' : ''}`}
            onClick={() => setFilterScope('all')}
          >
            Tutte
          </button>
          <button
            className={`notes-filter ${filterScope === 'chat' ? 'active' : ''}`}
            onClick={() => setFilterScope('chat')}
          >
            Questa chat
          </button>
          <button
            className={`notes-filter ${filterScope === 'global' ? 'active' : ''}`}
            onClick={() => setFilterScope('global')}
          >
            Globali
          </button>
        </div>

        {/* Notes list */}
        <div className="notes-list">
          {filteredNotes.length === 0 ? (
            <div className="notes-empty">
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
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                  <p>Nessuna nota</p>
                  <span>Crea una nota per appuntare idee e informazioni</span>
                </>
              )}
            </div>
          ) : (
            filteredNotes.map(note => {
              const color = NOTE_COLORS[note.color] || NOTE_COLORS.yellow
              return (
                <div
                  key={note.id}
                  className="note-card"
                  style={{ '--note-color': color.border, '--note-bg': color.bg }}
                  onClick={() => setEditingNote(note)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/json', JSON.stringify({
                      type: 'note',
                      id: note.id,
                      title: note.title || 'Nota',
                      color: note.color
                    }))
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                >
                  <div className="note-card-header">
                    <span className="note-dot" style={{ background: color.dot }} />
                    <span className="note-title">{note.title || 'Senza titolo'}</span>
                    <span className="note-date">{formatDate(note.updated)}</span>
                  </div>
                  <p className="note-preview">
                    {note.content?.slice(0, 100) || 'Nessun contenuto'}
                    {note.content?.length > 100 && '...'}
                  </p>
                  <div className="note-actions">
                    {note.conversationId && (
                      <span className="note-scope-badge">Chat</span>
                    )}
                    <button
                      className="note-pin-btn"
                      onClick={(e) => { e.stopPropagation(); onPinToWall?.(note, 'left') }}
                      title="Fissa a sinistra"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                        <path d="M2 17l10 5 10-5"/>
                        <path d="M2 12l10 5 10-5"/>
                      </svg>
                    </button>
                    <button
                      className="note-delete-btn"
                      onClick={(e) => { e.stopPropagation(); handleDeleteNote(note.id) }}
                      title="Elimina"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Hint drag */}
        <div className="notes-footer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 9l-3 3 3 3"/>
            <path d="M19 9l3 3-3 3"/>
          </svg>
          Trascina una nota verso i bordi per fissarla
        </div>
      </div>

      {/* Edit Modal */}
      {editingNote !== null && (
        <NoteForm
          note={editingNote}
          onSave={handleSaveNote}
          onCancel={() => setEditingNote(null)}
          currentConversationId={currentConversationId}
        />
      )}
    </>
  )
}

// Form per creazione/modifica nota
function NoteForm({ note, onSave, onCancel, currentConversationId }) {
  const isNew = !note.id
  const titleRef = useRef(null)
  const [form, setForm] = useState({
    title: note.title || '',
    content: note.content || '',
    color: note.color || 'yellow',
    conversationId: note.conversationId
  })

  useEffect(() => {
    setTimeout(() => titleRef.current?.focus(), 100)
  }, [])

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.content.trim() && !form.title.trim()) return
    onSave({
      ...note,
      ...form,
      updated: Date.now()
    })
  }

  return (
    <div className="note-form-overlay" onClick={onCancel}>
      <div className="note-form" onClick={e => e.stopPropagation()}>
        <div className="note-form-header">
          <h3>{isNew ? 'Nuova nota' : 'Modifica nota'}</h3>
          <button className="note-form-close" onClick={onCancel}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Titolo */}
          <input
            ref={titleRef}
            type="text"
            className="note-form-title"
            placeholder="Titolo (opzionale)"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          />

          {/* Contenuto */}
          <textarea
            className="note-form-content"
            placeholder="Scrivi la tua nota..."
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            rows={8}
          />

          {/* Colore */}
          <div className="note-form-colors">
            {Object.entries(NOTE_COLORS).map(([colorId, colorVal]) => (
              <button
                key={colorId}
                type="button"
                className={`note-color-btn ${form.color === colorId ? 'active' : ''}`}
                style={{ background: colorVal.dot }}
                onClick={() => setForm(f => ({ ...f, color: colorId }))}
              />
            ))}
          </div>

          {/* Scope */}
          <label className="note-form-scope">
            <input
              type="checkbox"
              checked={form.conversationId === currentConversationId}
              onChange={e => setForm(f => ({
                ...f,
                conversationId: e.target.checked ? currentConversationId : null
              }))}
            />
            <span>Collega a questa chat</span>
          </label>

          {/* Actions */}
          <div className="note-form-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Annulla
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!form.content.trim() && !form.title.trim()}
            >
              {isNew ? 'Crea' : 'Salva'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
