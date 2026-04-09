import { useRef, useState, useEffect, useCallback } from 'react'

/**
 * FloatingWindow - Finestra mobile stile PiP
 * - Trascinabile ovunque
 * - Ridimensionabile
 * - Minimizza a icona (pallino trascinabile)
 * - Persiste tra le chat
 */
export default function FloatingWindow({ code, id, onClose }) {
  const windowRef = useRef(null)
  const iframeRef = useRef(null)

  const [pos, setPos] = useState({ x: 100, y: 100 })
  const [size, setSize] = useState({ w: 550, h: 450 })
  const [minimized, setMinimized] = useState(false) // true = icona
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [copied, setCopied] = useState(false)

  const dragOffset = useRef({ x: 0, y: 0 })
  const lastSize = useRef({ w: 550, h: 450 }) // Ricorda dimensione prima di minimizzare

  // Scrivi contenuto nell'iframe con delay per stabilizzare il render
  useEffect(() => {
    if (minimized || !iframeRef.current) return
    // Delay per permettere al container di stabilizzarsi
    const timer = setTimeout(() => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return
      doc.open()
      doc.write(code)
      doc.close()
    }, 100)
    return () => clearTimeout(timer)
  }, [code, minimized])

  // Centra all'apertura
  useEffect(() => {
    const w = Math.min(600, window.innerWidth - 100)
    const h = Math.min(500, window.innerHeight - 100)
    setSize({ w, h })
    lastSize.current = { w, h }
    setPos({
      x: (window.innerWidth - w) / 2,
      y: (window.innerHeight - h) / 2
    })
  }, [])

  // ESC chiude
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  // Drag
  const onDragStart = useCallback((e) => {
    if (e.target.closest('button')) return
    e.preventDefault()
    const rect = windowRef.current?.getBoundingClientRect()
    if (!rect) return
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    setDragging(true)
  }, [])

  const onDrag = useCallback((e) => {
    if (!dragging) return
    const maxX = window.innerWidth - (minimized ? 50 : 100)
    const maxY = window.innerHeight - 40
    setPos({
      x: Math.max(0, Math.min(maxX, e.clientX - dragOffset.current.x)),
      y: Math.max(0, Math.min(maxY, e.clientY - dragOffset.current.y))
    })
  }, [dragging, minimized])

  // Resize
  const onResizeStart = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setResizing(true)
  }, [])

  const onResize = useCallback((e) => {
    if (!resizing) return
    const rect = windowRef.current?.getBoundingClientRect()
    if (!rect) return
    const w = Math.max(300, Math.min(window.innerWidth - rect.left - 20, e.clientX - rect.left))
    const h = Math.max(200, Math.min(window.innerHeight - rect.top - 20, e.clientY - rect.top))
    setSize({ w, h })
    lastSize.current = { w, h }
  }, [resizing])

  // Global mouse
  useEffect(() => {
    if (!dragging && !resizing) return
    const onMove = (e) => { dragging ? onDrag(e) : onResize(e) }
    const onUp = () => { setDragging(false); setResizing(false) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [dragging, resizing, onDrag, onResize])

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

  const toggleMinimize = () => {
    if (minimized) {
      // Espandi: ripristina dimensione
      setSize(lastSize.current)
    } else {
      // Minimizza: salva dimensione corrente
      lastSize.current = { ...size }
    }
    setMinimized(!minimized)
  }

  // ═══════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════

  // Modalità ICONA (minimizzata)
  if (minimized) {
    return (
      <div
        ref={windowRef}
        className="float-icon"
        style={{ left: pos.x, top: pos.y }}
        onMouseDown={onDragStart}
        onDoubleClick={toggleMinimize}
        title="Doppio click per espandere"
      >
        <span className="float-icon-label">Anteprima</span>
        <button className="float-icon-close" onClick={onClose} title="Chiudi">×</button>
      </div>
    )
  }

  // Modalità FINESTRA
  return (
    <div
      ref={windowRef}
      className={`float-window ${dragging ? 'dragging' : ''} ${resizing ? 'resizing' : ''}`}
      style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
    >
      {/* Titlebar */}
      <div className="float-titlebar" onMouseDown={onDragStart}>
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

      {/* Content - disabilita pointer durante drag/resize */}
      <div className="float-content">
        <iframe
          ref={iframeRef}
          className="float-iframe"
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
          style={{ pointerEvents: (dragging || resizing) ? 'none' : 'auto' }}
          title={`float-${id}`}
        />
        <div className="float-resize" onMouseDown={onResizeStart} />
      </div>
    </div>
  )
}
