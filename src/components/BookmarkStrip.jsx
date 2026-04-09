import { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { BOOKMARK_COLORS } from '../lib/store'

/**
 * Striscia segnalibri - MULTIPLI aperti contemporaneamente
 * - Hover pallino = preview
 * - Doppio click riga = BLOCCA (può avere più bloccati)
 * - Doppio click su bloccato = TRASPARENTE (lavori sotto)
 * - Doppio click pallino = vai al segnalibro
 * - openBookmark(id) = apre da esterno (BottomBar)
 */
const BookmarkStrip = forwardRef(function BookmarkStrip({
  bookmarks,
  currentConversationId,
  onGoTo,
  onUpdateLabel,
  onDelete,
  onReorder,
  side = 'left', // 'left' = questa chat, 'right' = tutte le chat
  showAll = false // true = mostra tutti i segnalibri (non filtra per conversazione)
}, ref) {
  const [hoveredId, setHoveredId] = useState(null)
  const [lockedIds, setLockedIds] = useState(new Set())
  const [transparentIds, setTransparentIds] = useState(new Set())
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [dragId, setDragId] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const [sizes, setSizes] = useState({}) // { bmId: { width, height } }
  const [resizing, setResizing] = useState(null) // { bmId, startX, startY, startW, startH }
  const [floatingPos, setFloatingPos] = useState({}) // { bmId: { x, y } } - posizioni libere
  const [draggingDot, setDraggingDot] = useState(null) // { bmId, startX, startY, origX, origY }
  const [scrollPos, setScrollPos] = useState({}) // { bmId: { top, percent, visibleStart } }
  const hoverTimeoutRef = useRef(null)
  const textRefs = useRef({}) // ref per gli elementi di testo scrollabili

  // Resize handlers - supporta tutte le direzioni
  // direction: 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'
  function startResize(e, bmId, currentW, currentH, direction = 'se') {
    e.preventDefault()
    e.stopPropagation()
    const rect = e.target.closest('.bookmark-line')?.getBoundingClientRect()
    setResizing({
      bmId,
      direction,
      startX: e.clientX,
      startY: e.clientY,
      startW: currentW || 300,
      startH: currentH || 120,
      startLeft: rect?.left || 0,
      startTop: rect?.top || 0
    })
  }

  useEffect(() => {
    if (!resizing) return
    function onMove(e) {
      const dx = e.clientX - resizing.startX
      const dy = e.clientY - resizing.startY
      const dir = resizing.direction

      let newW = resizing.startW
      let newH = resizing.startH
      let offsetX = 0
      let offsetY = 0

      // Orizzontale
      if (dir.includes('e')) newW = resizing.startW + dx
      if (dir.includes('w')) { newW = resizing.startW - dx; offsetX = dx }

      // Verticale
      if (dir.includes('s')) newH = resizing.startH + dy
      if (dir.includes('n')) { newH = resizing.startH - dy; offsetY = dy }

      // Limiti
      newW = Math.max(120, Math.min(600, newW))
      newH = Math.max(50, Math.min(400, newH))

      setSizes(prev => ({
        ...prev,
        [resizing.bmId]: { width: newW, height: newH }
      }))
    }
    function onUp() { setResizing(null) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [resizing, side])

  // Filtra: showAll = tutti, altrimenti solo questa conversazione
  const currentBookmarks = showAll
    ? bookmarks.filter(b => b.conversationId !== currentConversationId) // globali = escludi corrente
    : bookmarks.filter(b => b.conversationId === currentConversationId)

  // Drag handlers
  function handleDragStart(e, bmId) {
    setDragId(bmId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', bmId)
  }

  function handleDragOver(e, bmId) {
    e.preventDefault()
    if (bmId !== dragId) setDragOverId(bmId)
  }

  function handleDragEnd() {
    if (dragId && dragOverId && dragId !== dragOverId) {
      onReorder?.(dragId, dragOverId)
    }
    setDragId(null)
    setDragOverId(null)
  }

  // Espone metodi per controllo esterno
  useImperativeHandle(ref, () => ({
    openBookmark: (bmId) => {
      setLockedIds(prev => new Set([...prev, bmId]))
    },
    resetPositions: () => {
      setFloatingPos({})
    }
  }))

  // Drag del pallino per posizione libera
  function startDotDrag(e, bmId) {
    if (e.button !== 0) return // solo click sinistro
    e.preventDefault()
    const pos = floatingPos[bmId]
    setDraggingDot({
      bmId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos?.x ?? e.target.getBoundingClientRect().left,
      origY: pos?.y ?? e.target.getBoundingClientRect().top
    })
  }

  useEffect(() => {
    if (!draggingDot) return
    function onMove(e) {
      const dx = e.clientX - draggingDot.startX
      const dy = e.clientY - draggingDot.startY
      setFloatingPos(prev => ({
        ...prev,
        [draggingDot.bmId]: {
          x: Math.max(0, draggingDot.origX + dx),
          y: Math.max(50, Math.min(window.innerHeight - 100, draggingDot.origY + dy))
        }
      }))
    }
    function onUp() { setDraggingDot(null) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [draggingDot])

  function handleDotEnter(bmId) {
    clearTimeout(hoverTimeoutRef.current)
    // Delay 1 secondo prima di aprire - evita aperture accidentali
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredId(bmId)
    }, 800) // 0.8 secondi
  }

  function handleDotLeave(bmId) {
    clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = setTimeout(() => {
      if (!lockedIds.has(bmId)) {
        setHoveredId(null)
      }
    }, 200)
  }

  function handleRowEnter(bmId) {
    clearTimeout(hoverTimeoutRef.current)
    setHoveredId(bmId)
  }

  function handleRowLeave(bmId) {
    if (!lockedIds.has(bmId)) {
      hoverTimeoutRef.current = setTimeout(() => {
        if (hoveredId === bmId) setHoveredId(null)
      }, 150)
    }
  }

  function handleDotDoubleClick(bm) {
    onGoTo?.(bm)
  }

  function handleRowDoubleClick(bmId) {
    if (lockedIds.has(bmId)) {
      // Già bloccato → SBLOCCA (ritira)
      setLockedIds(prev => {
        const next = new Set(prev)
        next.delete(bmId)
        return next
      })
      setTransparentIds(prev => {
        const next = new Set(prev)
        next.delete(bmId)
        return next
      })
      setHoveredId(null)
    } else {
      // Non bloccato → blocca
      setLockedIds(prev => new Set([...prev, bmId]))
    }
  }

  function handleMinimize(bmId) {
    setLockedIds(prev => {
      const next = new Set(prev)
      next.delete(bmId)
      return next
    })
    setTransparentIds(prev => {
      const next = new Set(prev)
      next.delete(bmId)
      return next
    })
  }

  function handleClose(bmId) {
    onDelete?.(bmId)
    handleMinimize(bmId)
  }

  function handleRightClick(e, bm) {
    e.preventDefault()
    setEditingId(bm.id)
    setEditValue(bm.label || '')
  }

  function handleEditSubmit(bm) {
    onUpdateLabel?.(bm.id, editValue.slice(0, 6))
    setEditingId(null)
  }

  function handleEditKeyDown(e, bm) {
    if (e.key === 'Enter') handleEditSubmit(bm)
    else if (e.key === 'Escape') setEditingId(null)
  }

  if (currentBookmarks.length === 0) return null

  // Separa pallini nella striscia da quelli flottanti
  const stripBookmarks = currentBookmarks.filter(bm => !floatingPos[bm.id])
  const floatingBookmarks = currentBookmarks.filter(bm => floatingPos[bm.id])

  // Salva posizione scroll
  function handleTextScroll(e, bmId) {
    const el = e.target
    const percent = el.scrollTop / (el.scrollHeight - el.clientHeight || 1)
    // Calcola quale carattere è visibile all'inizio
    const charsPerLine = 50 // approssimativo
    const linesScrolled = Math.floor(el.scrollTop / 20) // ~20px per riga
    const visibleStart = linesScrolled * charsPerLine
    setScrollPos(prev => ({
      ...prev,
      [bmId]: { top: el.scrollTop, percent, visibleStart }
    }))
  }

  // Ripristina posizione scroll quando si apre
  useEffect(() => {
    lockedIds.forEach(bmId => {
      const saved = scrollPos[bmId]
      const el = textRefs.current[bmId]
      if (el && saved?.top > 0) {
        setTimeout(() => { el.scrollTop = saved.top }, 50)
      }
    })
  }, [lockedIds])

  function renderBookmark(bm, isFloating = false) {
    const color = BOOKMARK_COLORS[bm.color]
    const isHovered = hoveredId === bm.id
    const isLocked = lockedIds.has(bm.id)
    const isTransparent = transparentIds.has(bm.id)
    const isEditing = editingId === bm.id
    const label = bm.label || ''
    const fullText = bm.text || 'Segnalibro'

    // shortText: usa la posizione memorizzata o l'inizio
    const savedPos = scrollPos[bm.id]
    const startChar = savedPos?.visibleStart || 0
    const textFromPos = bm.text?.slice(startChar) || ''
    const shortText = (startChar > 0 ? '...' : '') + textFromPos.slice(0, 30) + (textFromPos.length > 30 ? '...' : '')

    const showLine = isHovered || isLocked
    const isDragging = dragId === bm.id
    const isDragOver = dragOverId === bm.id
    const size = sizes[bm.id] || {}
    const pos = floatingPos[bm.id]

    return (
      <div
        key={bm.id}
        className={`bookmark-row ${isHovered ? 'hovered' : ''} ${isLocked ? 'locked' : ''} ${isTransparent ? 'transparent' : ''} ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''} ${isFloating ? 'floating' : ''}`}
        style={isFloating ? { position: 'fixed', left: pos.x, top: pos.y, zIndex: 100 } : {}}
        draggable={!isLocked && !isFloating}
        onDragStart={(e) => handleDragStart(e, bm.id)}
        onDragOver={(e) => handleDragOver(e, bm.id)}
        onDragEnd={handleDragEnd}
      >
        {/* Pallino - trascinabile */}
        <div
          className={`bookmark-dot ${draggingDot?.bmId === bm.id ? 'grabbing' : ''}`}
          style={{ background: color?.dot, cursor: 'grab' }}
          onMouseDown={(e) => startDotDrag(e, bm.id)}
          onMouseEnter={() => !draggingDot && handleDotEnter(bm.id)}
          onMouseLeave={() => !draggingDot && handleDotLeave(bm.id)}
          onDoubleClick={() => handleDotDoubleClick(bm)}
          onContextMenu={(e) => handleRightClick(e, bm)}
          title={!showLine ? (label || shortText) : ''}
        >
          {isEditing ? (
            <input
              type="text"
              className="bookmark-label-input"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => handleEditKeyDown(e, bm)}
              onBlur={() => handleEditSubmit(bm)}
              autoFocus
              maxLength={6}
            />
          ) : (
            label && <span className="bookmark-label">{label.slice(0, 2)}</span>
          )}
        </div>

        {/* Riga espandibile */}
        {showLine && (
          <div
            ref={el => { if (isLocked) textRefs.current[bm.id] = el }}
            className={`bookmark-line ${resizing?.bmId === bm.id ? 'resizing' : ''}`}
            style={{
              '--bm-color': color?.line,
              ...(isLocked && size.width ? { width: size.width + 'px', maxWidth: 'none' } : {}),
              ...(isLocked && size.height ? { maxHeight: size.height + 'px' } : {})
            }}
            onMouseEnter={() => handleRowEnter(bm.id)}
            onMouseLeave={() => handleRowLeave(bm.id)}
            onScroll={isLocked ? (e) => handleTextScroll(e, bm.id) : undefined}
            onClick={() => isLocked && setTransparentIds(prev => {
              const next = new Set(prev)
              if (next.has(bm.id)) next.delete(bm.id)
              else next.add(bm.id)
              return next
            })}
            onDoubleClick={() => handleRowDoubleClick(bm.id)}
          >
            {/* Controlli */}
            {isLocked && (
              <div className="bookmark-controls">
                <button onClick={(e) => { e.stopPropagation(); handleDotDoubleClick(bm); }} title="Vai">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </button>
                <button onClick={(e) => { e.stopPropagation(); handleMinimize(bm.id); }} title="Chiudi" className="close-btn">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            )}

            {/* Contenuto */}
            <div className="bookmark-content">
              {label && <span className="bookmark-tag">{label}</span>}
              <span className="bookmark-text">{isLocked ? fullText : shortText}</span>
            </div>

            {/* Hint */}
            {!isLocked && <span className="bookmark-hint">2x = blocca</span>}
            {isLocked && <span className="bookmark-hint">{isTransparent ? 'click = mostra' : '2x = chiudi'}</span>}

            {/* Resize handles - tutti i lati e angoli */}
            {isLocked && (
              <>
                <div className="bm-resize bm-resize-n" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'n')} />
                <div className="bm-resize bm-resize-s" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 's')} />
                <div className="bm-resize bm-resize-e" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'e')} />
                <div className="bm-resize bm-resize-w" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'w')} />
                <div className="bm-resize bm-resize-ne" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'ne')} />
                <div className="bm-resize bm-resize-nw" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'nw')} />
                <div className="bm-resize bm-resize-se" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'se')} />
                <div className="bm-resize bm-resize-sw" onMouseDown={(e) => startResize(e, bm.id, size.width, size.height, 'sw')} />
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Striscia normale */}
      <div className={`bookmark-strip ${side}`}>
        {stripBookmarks.map(bm => renderBookmark(bm, false))}
      </div>
      {/* Pallini flottanti */}
      {floatingBookmarks.map(bm => renderBookmark(bm, true))}
    </>
  )
})

export default BookmarkStrip
