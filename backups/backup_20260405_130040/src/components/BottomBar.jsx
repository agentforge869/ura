import { useState, useRef } from 'react'
import { BOOKMARK_COLORS } from '../lib/store'

/**
 * Barra inferiore con due lati:
 * - SINISTRA: questa chat (anteprime + segnalibri)
 * - DESTRA: globale (finestre aperte + tutti i segnalibri)
 *
 * Hover 1s = apre lista
 * Click su item = vai direttamente
 */
export default function BottomBar({
  // Questa chat
  currentArtifacts,
  currentBookmarks,
  // Globale
  openWindows,
  allBookmarks,
  // Handlers
  onOpenArtifact,
  onCloseWindow,
  onOpenBookmark, // Apre pallino nella striscia
  onGoToBookmark, // Naviga al messaggio
  onOpenBookmarkPanel,
  onResetLeft, // Ripristina pallini sinistra
  onResetRight // Ripristina pallini destra
}) {
  const [leftExpanded, setLeftExpanded] = useState(null) // 'artifacts' | 'bookmarks' | null
  const [rightExpanded, setRightExpanded] = useState(null) // 'windows' | 'bookmarks' | null
  const hoverTimeoutRef = useRef(null)

  const hasCurrentArtifacts = currentArtifacts?.length > 0
  const hasCurrentBookmarks = currentBookmarks?.length > 0
  const hasOpenWindows = openWindows?.length > 0
  const hasAllBookmarks = allBookmarks?.length > 0

  // Niente da mostrare
  if (!hasCurrentArtifacts && !hasCurrentBookmarks && !hasOpenWindows && !hasAllBookmarks) {
    return null
  }

  // Hover handlers con delay 1s
  function handleMouseEnter(side, type) {
    clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      if (side === 'left') setLeftExpanded(type)
      else setRightExpanded(type)
    }, 800) // 0.8 secondi
  }

  function handleMouseLeave(side) {
    clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      if (side === 'left') setLeftExpanded(null)
      else setRightExpanded(null)
    }, 300)
  }

  function handlePopupEnter() {
    clearTimeout(hoverTimeoutRef.current)
  }

  function handlePopupLeave(side) {
    hoverTimeoutRef.current = setTimeout(() => {
      if (side === 'left') setLeftExpanded(null)
      else setRightExpanded(null)
    }, 200)
  }

  return (
    <div className="bottom-bar">
      {/* ═══ SINISTRA: Questa chat ═══ */}
      <div className="bottom-bar-left">
        {/* Anteprime questa chat */}
        {hasCurrentArtifacts && (
          <div className="bottom-item">
            <button
              className={`bottom-btn ${leftExpanded === 'artifacts' ? 'active' : ''}`}
              onMouseEnter={() => handleMouseEnter('left', 'artifacts')}
              onMouseLeave={() => handleMouseLeave('left')}
              title="Anteprime in questa chat"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <path d="M3 9h18"/>
              </svg>
              <span>{currentArtifacts.length}</span>
            </button>
            {leftExpanded === 'artifacts' && (
              <div
                className="bottom-popup left"
                onMouseEnter={handlePopupEnter}
                onMouseLeave={() => handlePopupLeave('left')}
              >
                <div className="bottom-popup-head">
                  <span>Anteprime in questa chat</span>
                </div>
                <div className="bottom-popup-list">
                  {currentArtifacts.map((art, i) => (
                    <div
                      key={art.id || i}
                      className="bottom-popup-item"
                      onClick={() => { onOpenArtifact?.(art); setLeftExpanded(null); }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <path d="M3 9h18"/>
                      </svg>
                      <span>Anteprima {i + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Segnalibri questa chat */}
        {hasCurrentBookmarks && (
          <div className="bottom-item">
            <button
              className={`bottom-btn ${leftExpanded === 'bookmarks' ? 'active' : ''}`}
              onMouseEnter={() => handleMouseEnter('left', 'bookmarks')}
              onMouseLeave={() => handleMouseLeave('left')}
              title="Segnalibri in questa chat"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
              <span>{currentBookmarks.length}</span>
            </button>
            {leftExpanded === 'bookmarks' && (
              <div
                className="bottom-popup left"
                onMouseEnter={handlePopupEnter}
                onMouseLeave={() => handlePopupLeave('left')}
              >
                <div className="bottom-popup-head">
                  <span>Segnalibri in questa chat</span>
                </div>
                <div className="bottom-popup-list">
                  {currentBookmarks.map(bm => (
                    <div
                      key={bm.id}
                      className="bottom-popup-item bookmark"
                      onClick={() => { onOpenBookmark?.(bm); setLeftExpanded(null); }}
                    >
                      <div className="bottom-popup-dot" style={{ background: BOOKMARK_COLORS[bm.color]?.dot }} />
                      <span>{bm.label || bm.text?.slice(0, 40) || 'Segnalibro'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ripristina pallini sinistra */}
        {hasCurrentBookmarks && (
          <button
            className="bottom-btn reset"
            onClick={onResetLeft}
            title="Ripristina segnalibri"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
          </button>
        )}
      </div>

      {/* ═══ DESTRA: Globale ═══ */}
      <div className="bottom-bar-right">
        {/* Finestre aperte (globale) */}
        {hasOpenWindows && (
          <div className="bottom-item">
            <button
              className={`bottom-btn windows ${rightExpanded === 'windows' ? 'active' : ''}`}
              onMouseEnter={() => handleMouseEnter('right', 'windows')}
              onMouseLeave={() => handleMouseLeave('right')}
              title="Finestre aperte"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2"/>
                <line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
              <span>{openWindows.length}</span>
            </button>
            {rightExpanded === 'windows' && (
              <div
                className="bottom-popup right"
                onMouseEnter={handlePopupEnter}
                onMouseLeave={() => handlePopupLeave('right')}
              >
                <div className="bottom-popup-head">
                  <span>Finestre aperte</span>
                </div>
                <div className="bottom-popup-list">
                  {openWindows.map((win, i) => (
                    <div key={win.id || i} className="bottom-popup-item window">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="2" y="3" width="20" height="14" rx="2"/>
                      </svg>
                      <span>{win.title || `Finestra ${i + 1}`}</span>
                      <button
                        className="close-mini"
                        onClick={(e) => { e.stopPropagation(); onCloseWindow?.(win.id); }}
                        title="Chiudi"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tutti i segnalibri (globale) */}
        {hasAllBookmarks && (
          <div className="bottom-item">
            <button
              className={`bottom-btn bookmarks-all ${rightExpanded === 'bookmarks' ? 'active' : ''}`}
              onMouseEnter={() => handleMouseEnter('right', 'bookmarks')}
              onMouseLeave={() => handleMouseLeave('right')}
              title="Tutti i segnalibri"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
              <span>{allBookmarks.length}</span>
            </button>
            {rightExpanded === 'bookmarks' && (
              <div
                className="bottom-popup right"
                onMouseEnter={handlePopupEnter}
                onMouseLeave={() => handlePopupLeave('right')}
              >
                <div className="bottom-popup-head">
                  <span>Tutti i segnalibri</span>
                  <button onClick={() => { onOpenBookmarkPanel?.(); setRightExpanded(null); }}>
                    Apri pannello
                  </button>
                </div>
                <div className="bottom-popup-list">
                  {allBookmarks.slice(0, 10).map(bm => (
                    <div
                      key={bm.id}
                      className="bottom-popup-item bookmark"
                      onClick={() => { onOpenBookmark?.(bm); setRightExpanded(null); }}
                    >
                      <div className="bottom-popup-dot" style={{ background: BOOKMARK_COLORS[bm.color]?.dot }} />
                      <span>{bm.label || bm.text?.slice(0, 40) || 'Segnalibro'}</span>
                    </div>
                  ))}
                  {allBookmarks.length > 10 && (
                    <div className="bottom-popup-more">+{allBookmarks.length - 10} altri...</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ripristina pallini destra */}
        {allBookmarks.length > 0 && (
          <button
            className="bottom-btn reset"
            onClick={onResetRight}
            title="Ripristina segnalibri"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
