import { useRef, useState, useEffect, useCallback } from 'react'

/**
 * FloatingWindow - Sistema avanzato finestre fluttuanti
 * - Drag & drop ovunque
 * - Dock ai bordi (minimizza come tab)
 * - Swipe up/down per chiudere
 * - Resize da angolo
 * - Touch support
 */
export default function FloatingWindow({ code, id, onClose }) {
  const windowRef = useRef(null)
  const iframeRef = useRef(null)

  // Stati
  const [pos, setPos] = useState({ x: 100, y: 100 })
  const [size, setSize] = useState({ w: 550, h: 450 })
  const [mode, setMode] = useState('window') // 'window' | 'minimized' | 'docked-left' | 'docked-right' | 'docked-bottom'
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [showDockZones, setShowDockZones] = useState(false)
  const [hoveredZone, setHoveredZone] = useState(null)
  const [copied, setCopied] = useState(false)

  // Refs
  const dragOffset = useRef({ x: 0, y: 0 })
  const lastSize = useRef({ w: 550, h: 450 })
  const lastPos = useRef({ x: 100, y: 100 })
  const dragStart = useRef({ x: 0, y: 0, time: 0 })
  const velocity = useRef({ x: 0, y: 0 })

  // Dock zone thresholds
  const DOCK_THRESHOLD = 60
  const SWIPE_THRESHOLD = 800 // pixels/sec

  // Scrivi contenuto nell'iframe
  useEffect(() => {
    if (mode !== 'window' || !iframeRef.current) return
    const timer = setTimeout(() => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return
      doc.open()
      doc.write(code)
      doc.close()
    }, 100)
    return () => clearTimeout(timer)
  }, [code, mode])

  // Centra all'apertura
  useEffect(() => {
    const w = Math.min(600, window.innerWidth - 100)
    const h = Math.min(500, window.innerHeight - 100)
    setSize({ w, h })
    lastSize.current = { w, h }
    const x = (window.innerWidth - w) / 2
    const y = (window.innerHeight - h) / 2
    setPos({ x, y })
    lastPos.current = { x, y }
  }, [])

  // ESC chiude
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  // Detect dock zone
  const getDockZone = useCallback((x, y) => {
    const w = window.innerWidth
    const h = window.innerHeight
    if (x < DOCK_THRESHOLD) return 'left'
    if (x > w - DOCK_THRESHOLD) return 'right'
    if (y > h - DOCK_THRESHOLD) return 'bottom'
    if (y < DOCK_THRESHOLD) return 'top' // top = close zone
    return null
  }, [])

  // Drag Start
  const onDragStart = useCallback((e) => {
    if (e.target.closest('button')) return
    e.preventDefault()

    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY

    const rect = windowRef.current?.getBoundingClientRect()
    if (!rect) return

    dragOffset.current = { x: clientX - rect.left, y: clientY - rect.top }
    dragStart.current = { x: clientX, y: clientY, time: Date.now() }

    setDragging(true)
    setShowDockZones(true)
  }, [])

  // Drag Move
  const onDrag = useCallback((e) => {
    if (!dragging) return

    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY

    // Calculate velocity
    const dt = (Date.now() - dragStart.current.time) / 1000
    if (dt > 0) {
      velocity.current = {
        x: (clientX - dragStart.current.x) / dt,
        y: (clientY - dragStart.current.y) / dt
      }
    }

    // Update position
    const maxX = window.innerWidth - (mode === 'minimized' ? 50 : 100)
    const maxY = window.innerHeight - 40
    const newX = Math.max(0, Math.min(maxX, clientX - dragOffset.current.x))
    const newY = Math.max(0, Math.min(maxY, clientY - dragOffset.current.y))
    setPos({ x: newX, y: newY })

    // Check dock zones
    const zone = getDockZone(clientX, clientY)
    setHoveredZone(zone)
  }, [dragging, mode, getDockZone])

  // Drag End
  const onDragEnd = useCallback(() => {
    if (!dragging) return

    setDragging(false)
    setShowDockZones(false)

    // Check swipe to close (fast upward swipe)
    if (Math.abs(velocity.current.y) > SWIPE_THRESHOLD && velocity.current.y < 0) {
      onClose()
      return
    }

    // Check dock zones
    if (hoveredZone === 'left') {
      lastPos.current = { ...pos }
      lastSize.current = { ...size }
      setMode('docked-left')
    } else if (hoveredZone === 'right') {
      lastPos.current = { ...pos }
      lastSize.current = { ...size }
      setMode('docked-right')
    } else if (hoveredZone === 'bottom') {
      lastPos.current = { ...pos }
      lastSize.current = { ...size }
      setMode('docked-bottom')
    } else if (hoveredZone === 'top') {
      // Swipe to top = close
      onClose()
    }

    setHoveredZone(null)
    velocity.current = { x: 0, y: 0 }
  }, [dragging, hoveredZone, pos, size, onClose])

  // Resize
  const onResizeStart = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setResizing(true)
  }, [])

  const onResize = useCallback((e) => {
    if (!resizing) return
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    const rect = windowRef.current?.getBoundingClientRect()
    if (!rect) return
    const w = Math.max(300, Math.min(window.innerWidth - rect.left - 20, clientX - rect.left))
    const h = Math.max(200, Math.min(window.innerHeight - rect.top - 20, clientY - rect.top))
    setSize({ w, h })
    lastSize.current = { w, h }
  }, [resizing])

  // Global mouse/touch events
  useEffect(() => {
    if (!dragging && !resizing) return

    const onMove = (e) => { dragging ? onDrag(e) : onResize(e) }
    const onUp = () => {
      if (dragging) onDragEnd()
      setResizing(false)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onUp)

    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onUp)
    }
  }, [dragging, resizing, onDrag, onResize, onDragEnd])

  // Undock - restore to window
  const undock = useCallback(() => {
    setMode('window')
    setPos(lastPos.current)
    setSize(lastSize.current)
  }, [])

  const toggleMinimize = () => {
    if (mode === 'minimized') {
      setMode('window')
      setSize(lastSize.current)
    } else {
      lastSize.current = { ...size }
      setMode('minimized')
    }
  }

  const copy = () => {
    navigator.clipboard.writeText(code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const download = () => {
    const blob = new Blob([code], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ura-${id}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ═══════════════════════════════════════
  // RENDER DOCK ZONES (during drag)
  // ═══════════════════════════════════════
  const renderDockZones = () => {
    if (!showDockZones) return null
    return (
      <div className="dock-zones">
        <div className={`dock-zone dock-zone-left ${hoveredZone === 'left' ? 'active' : ''}`}>
          <div className="dock-zone-icon">◀</div>
        </div>
        <div className={`dock-zone dock-zone-right ${hoveredZone === 'right' ? 'active' : ''}`}>
          <div className="dock-zone-icon">▶</div>
        </div>
        <div className={`dock-zone dock-zone-bottom ${hoveredZone === 'bottom' ? 'active' : ''}`}>
          <div className="dock-zone-icon">▼</div>
        </div>
        <div className={`dock-zone dock-zone-top ${hoveredZone === 'top' ? 'active' : ''}`}>
          <div className="dock-zone-icon">✕ Chiudi</div>
        </div>
      </div>
    )
  }

  // ═══════════════════════════════════════
  // RENDER DOCKED STATE (tab on edge)
  // ═══════════════════════════════════════
  if (mode.startsWith('docked-')) {
    const side = mode.replace('docked-', '')
    return (
      <>
        {renderDockZones()}
        <div
          ref={windowRef}
          className={`float-docked float-docked-${side}`}
          onClick={undock}
          onMouseDown={onDragStart}
          onTouchStart={onDragStart}
        >
          <div className="float-docked-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <path d="M9 3v18M21 9H9"/>
            </svg>
          </div>
          <span className="float-docked-label">Anteprima</span>
          <button className="float-docked-close" onClick={(e) => { e.stopPropagation(); onClose() }}>×</button>
        </div>
      </>
    )
  }

  // ═══════════════════════════════════════
  // RENDER MINIMIZED STATE (floating icon)
  // ═══════════════════════════════════════
  if (mode === 'minimized') {
    return (
      <>
        {renderDockZones()}
        <div
          ref={windowRef}
          className={`float-icon ${dragging ? 'dragging' : ''}`}
          style={{ left: pos.x, top: pos.y }}
          onMouseDown={onDragStart}
          onTouchStart={onDragStart}
          onDoubleClick={toggleMinimize}
          title="Doppio click per espandere • Trascina ai bordi per dockare"
        >
          <div className="float-icon-preview">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <path d="M9 3v18M21 9H9"/>
            </svg>
          </div>
          <span className="float-icon-label">Anteprima</span>
          <button className="float-icon-close" onClick={onClose} title="Chiudi">×</button>
        </div>
      </>
    )
  }

  // ═══════════════════════════════════════
  // RENDER WINDOW STATE
  // ═══════════════════════════════════════
  return (
    <>
      {renderDockZones()}
      <div
        ref={windowRef}
        className={`float-window ${dragging ? 'dragging' : ''} ${resizing ? 'resizing' : ''}`}
        style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
      >
        {/* Titlebar */}
        <div
          className="float-titlebar"
          onMouseDown={onDragStart}
          onTouchStart={onDragStart}
        >
          <div className="float-controls">
            <button className="float-ctrl close" onClick={onClose} title="Chiudi" />
            <button className="float-ctrl minimize" onClick={toggleMinimize} title="Minimizza" />
          </div>
          <span className="float-title">Anteprima</span>
          <div className="float-actions">
            <button className="art-btn" onClick={copy}>{copied ? '✓' : 'Copia'}</button>
            <button className="art-btn" onClick={download}>Scarica</button>
          </div>
        </div>

        {/* Drag hint */}
        {dragging && (
          <div className="float-drag-hint">
            Trascina ai bordi per dockare • Verso l'alto per chiudere
          </div>
        )}

        {/* Content */}
        <div className="float-content">
          <iframe
            ref={iframeRef}
            className="float-iframe"
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            style={{ pointerEvents: (dragging || resizing) ? 'none' : 'auto' }}
            title={`float-${id}`}
          />
          <div
            className="float-resize"
            onMouseDown={onResizeStart}
            onTouchStart={onResizeStart}
          />
        </div>
      </div>
    </>
  )
}
