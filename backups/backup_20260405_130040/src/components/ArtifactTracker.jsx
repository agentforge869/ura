import { useState } from 'react'

/**
 * Tracker anteprime - mostra tutte le anteprime create
 * - Pallino flottante che segue la pagina
 * - Click = apri lista
 * - Mostra anteprime da tutte le conversazioni
 */
export default function ArtifactTracker({ artifacts, onOpen, onClose }) {
  const [expanded, setExpanded] = useState(false)

  if (artifacts.length === 0) return null

  return (
    <div className="artifact-tracker">
      {/* Pallino principale */}
      <button
        className={`artifact-tracker-btn ${expanded ? 'expanded' : ''}`}
        onClick={() => setExpanded(!expanded)}
        title={`${artifacts.length} anteprima${artifacts.length > 1 ? 'e' : ''}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M3 9h18"/>
          <path d="M9 21V9"/>
        </svg>
        <span className="artifact-tracker-count">{artifacts.length}</span>
      </button>

      {/* Lista espansa */}
      {expanded && (
        <div className="artifact-tracker-list">
          <div className="artifact-tracker-head">
            <span>Anteprime</span>
            <button onClick={() => setExpanded(false)}>&times;</button>
          </div>
          {artifacts.map((art, i) => (
            <div key={art.id || i} className="artifact-tracker-item">
              <div className="artifact-tracker-preview">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <path d="M3 9h18"/>
                </svg>
              </div>
              <div className="artifact-tracker-info">
                <span className="artifact-tracker-title">{art.title || `Anteprima ${i + 1}`}</span>
                <span className="artifact-tracker-chat">{art.chatTitle || 'Chat'}</span>
              </div>
              <div className="artifact-tracker-actions">
                <button onClick={() => onOpen?.(art)} title="Apri">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </button>
                <button onClick={() => onClose?.(art.id)} title="Chiudi">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
