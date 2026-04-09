import { useState } from 'react'
import { BOOKMARK_COLORS } from '../lib/store'

export default function BookmarkPanel({ bookmarks, onClose, onDelete, onCopy, onGoTo, onUpdateLabel }) {
  const [copied, setCopied] = useState(null)
  const [expandedIds, setExpandedIds] = useState(new Set())
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')

  function handleCopy(bm) {
    navigator.clipboard.writeText(bm.text).catch(() => {})
    setCopied(bm.id)
    onCopy?.(bm)
    setTimeout(() => setCopied(null), 1500)
  }

  function formatDate(ts) {
    const d = new Date(ts)
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  function toggleExpand(bmId) {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(bmId)) next.delete(bmId)
      else next.add(bmId)
      return next
    })
  }

  function startEditLabel(bm) {
    setEditingId(bm.id)
    setEditValue(bm.label || '')
  }

  function saveLabel(bmId) {
    onUpdateLabel?.(bmId, editValue.trim().slice(0, 8))
    setEditingId(null)
  }

  function handleKeyDown(e, bmId) {
    if (e.key === 'Enter') saveLabel(bmId)
    if (e.key === 'Escape') setEditingId(null)
  }

  // Genera titolo dal testo (prime parole)
  function getTitle(bm) {
    if (bm.label) return bm.label
    const text = bm.text || ''
    const words = text.split(/\s+/).slice(0, 5).join(' ')
    return words.length > 40 ? words.slice(0, 40) + '...' : words
  }

  return (
    <div className="bookmark-panel">
      <div className="bookmark-panel-head">
        <h3>Segnalibri</h3>
        <span className="bookmark-count">{bookmarks.length}</span>
        <button className="bookmark-close" onClick={onClose}>&times;</button>
      </div>

      <div className="bookmark-list">
        {bookmarks.length === 0 ? (
          <div className="bookmark-empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
            <p>Nessun segnalibro</p>
            <span>Clicca il pallino su un messaggio per salvarlo</span>
          </div>
        ) : (
          bookmarks.map(bm => {
            const isExpanded = expandedIds.has(bm.id)
            const isEditing = editingId === bm.id
            const color = BOOKMARK_COLORS[bm.color]

            return (
              <div
                key={bm.id}
                className={`bookmark-item ${isExpanded ? 'expanded' : ''}`}
                style={{ '--bm-color': color?.dot }}
                onDoubleClick={() => toggleExpand(bm.id)}
              >
                {/* Header con label e titolo */}
                <div className="bookmark-item-head">
                  {/* Label colorata - editabile */}
                  <div className="bookmark-label-wrap" onClick={(e) => { e.stopPropagation(); startEditLabel(bm) }}>
                    <span className="bookmark-dot-panel" style={{ background: color?.dot }} />
                    {isEditing ? (
                      <input
                        className="bookmark-label-edit"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveLabel(bm.id)}
                        onKeyDown={(e) => handleKeyDown(e, bm.id)}
                        autoFocus
                        maxLength={8}
                        placeholder="Nome..."
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span className="bookmark-label-text">
                        {bm.label ? bm.label.slice(0, 5) : ''}
                      </span>
                    )}
                  </div>

                  {/* Titolo */}
                  <span className="bookmark-title">{getTitle(bm)}</span>

                  {/* Data */}
                  <span className="bookmark-date">{formatDate(bm.createdAt)}</span>
                </div>

                {/* Contenuto - visibile solo se espanso */}
                {isExpanded && (
                  <div className="bookmark-body">
                    <div className="bookmark-full-text">{bm.text}</div>

                    {/* Azioni */}
                    <div className="bookmark-item-actions">
                      <button onClick={(e) => { e.stopPropagation(); handleCopy(bm) }} title="Copia">
                        {copied === bm.id ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        )}
                        <span>Copia</span>
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); onGoTo?.(bm) }} title="Vai al messaggio">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        <span>Vai</span>
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); onDelete?.(bm.id) }} title="Elimina" className="danger">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        <span>Elimina</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Hint quando chiuso */}
                {!isExpanded && (
                  <div className="bookmark-hint-panel">2x click = apri</div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
