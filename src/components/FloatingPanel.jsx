/**
 * FloatingPanel - Finestra flottante draggable/resizable
 * Come un'app Windows: trascina, ridimensiona, minimizza
 * Con animazione suck-in alla chiusura
 */

import { useState, useRef, useEffect, useCallback } from 'react'

export default function FloatingPanel({
  id,
  title,
  icon,
  children,
  isOpen,
  onClose,
  triggerRef, // Ref del bottone che apre il panel (per suck-in animation)
  defaultPosition = { x: 100, y: 100 },
  defaultSize = { width: 400, height: 500 },
  minSize = { width: 280, height: 200 },
  maxSize = { width: 800, height: 700 },
}) {
  const [position, setPosition] = useState(defaultPosition)
  const [size, setSize] = useState(defaultSize)
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [suckTarget, setSuckTarget] = useState(null)

  const panelRef = useRef(null)
  const dragStart = useRef({ x: 0, y: 0 })
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 })

  // Calcola posizione del bottone trigger per suck-in
  useEffect(() => {
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
  }, [triggerRef, isOpen])

  // Centra al primo open
  useEffect(() => {
    if (isOpen && !isClosing) {
      const centerX = (window.innerWidth - defaultSize.width) / 2
      const centerY = (window.innerHeight - defaultSize.height) / 2
      setPosition({ x: Math.max(20, centerX), y: Math.max(20, centerY) })
      setSize(defaultSize)
      setIsMinimized(false)
    }
  }, [isOpen])

  // Drag handlers
  const handleDragStart = useCallback((e) => {
    if (e.target.closest('.fp-resize-handle')) return
    e.preventDefault()
    setIsDragging(true)
    dragStart.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    }
  }, [position])

  const handleDragMove = useCallback((e) => {
    if (!isDragging) return
    const newX = Math.max(0, Math.min(window.innerWidth - size.width, e.clientX - dragStart.current.x))
    const newY = Math.max(0, Math.min(window.innerHeight - size.height, e.clientY - dragStart.current.y))
    setPosition({ x: newX, y: newY })
  }, [isDragging, size])

  const handleDragEnd = useCallback(() => {
    setIsDragging(false)
  }, [])

  // Resize handlers
  const handleResizeStart = useCallback((e, direction) => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(direction)
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
      width: size.width,
      height: size.height,
      posX: position.x,
      posY: position.y
    }
  }, [size, position])

  const handleResizeMove = useCallback((e) => {
    if (!isResizing) return
    const dx = e.clientX - resizeStart.current.x
    const dy = e.clientY - resizeStart.current.y

    let newWidth = resizeStart.current.width
    let newHeight = resizeStart.current.height
    let newX = resizeStart.current.posX
    let newY = resizeStart.current.posY

    if (isResizing.includes('e')) newWidth = Math.max(minSize.width, Math.min(maxSize.width, resizeStart.current.width + dx))
    if (isResizing.includes('w')) {
      newWidth = Math.max(minSize.width, Math.min(maxSize.width, resizeStart.current.width - dx))
      newX = resizeStart.current.posX + (resizeStart.current.width - newWidth)
    }
    if (isResizing.includes('s')) newHeight = Math.max(minSize.height, Math.min(maxSize.height, resizeStart.current.height + dy))
    if (isResizing.includes('n')) {
      newHeight = Math.max(minSize.height, Math.min(maxSize.height, resizeStart.current.height - dy))
      newY = resizeStart.current.posY + (resizeStart.current.height - newHeight)
    }

    setSize({ width: newWidth, height: newHeight })
    setPosition({ x: newX, y: newY })
  }, [isResizing, minSize, maxSize])

  const handleResizeEnd = useCallback(() => {
    setIsResizing(false)
  }, [])

  // Global mouse events
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleDragMove)
      window.addEventListener('mouseup', handleDragEnd)
      return () => {
        window.removeEventListener('mousemove', handleDragMove)
        window.removeEventListener('mouseup', handleDragEnd)
      }
    }
  }, [isDragging, handleDragMove, handleDragEnd])

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleResizeMove)
      window.addEventListener('mouseup', handleResizeEnd)
      return () => {
        window.removeEventListener('mousemove', handleResizeMove)
        window.removeEventListener('mouseup', handleResizeEnd)
      }
    }
  }, [isResizing, handleResizeMove, handleResizeEnd])

  // Chiusura con suck-in animation
  const handleClose = useCallback(() => {
    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 400)
  }, [onClose])

  // Minimize toggle
  const handleMinimize = useCallback(() => {
    setIsMinimized(!isMinimized)
  }, [isMinimized])

  if (!isOpen && !isClosing) return null

  const suckStyle = isClosing && suckTarget ? {
    '--suck-x': `${suckTarget.x}px`,
    '--suck-y': `${suckTarget.y}px`,
  } : {}

  return (
    <>
      {/* Overlay leggero */}
      <div
        className={`fp-overlay ${isClosing ? 'closing' : ''}`}
        onClick={handleClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={`floating-panel ${isDragging ? 'dragging' : ''} ${isClosing ? 'closing' : ''} ${isMinimized ? 'minimized' : ''}`}
        style={{
          left: position.x,
          top: position.y,
          width: size.width,
          height: isMinimized ? 48 : size.height,
          ...suckStyle
        }}
      >
        {/* Header - draggable */}
        <div
          className="fp-header"
          onMouseDown={handleDragStart}
        >
          <div className="fp-title">
            <span className="fp-icon">{icon}</span>
            <span>{title}</span>
          </div>
          <div className="fp-controls">
            <button className="fp-btn fp-minimize" onClick={handleMinimize}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
            <button className="fp-btn fp-close" onClick={handleClose}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        {!isMinimized && (
          <div className="fp-content">
            {children}
          </div>
        )}

        {/* Resize handles */}
        {!isMinimized && (
          <>
            <div className="fp-resize-handle fp-resize-n" onMouseDown={(e) => handleResizeStart(e, 'n')} />
            <div className="fp-resize-handle fp-resize-s" onMouseDown={(e) => handleResizeStart(e, 's')} />
            <div className="fp-resize-handle fp-resize-e" onMouseDown={(e) => handleResizeStart(e, 'e')} />
            <div className="fp-resize-handle fp-resize-w" onMouseDown={(e) => handleResizeStart(e, 'w')} />
            <div className="fp-resize-handle fp-resize-ne" onMouseDown={(e) => handleResizeStart(e, 'ne')} />
            <div className="fp-resize-handle fp-resize-nw" onMouseDown={(e) => handleResizeStart(e, 'nw')} />
            <div className="fp-resize-handle fp-resize-se" onMouseDown={(e) => handleResizeStart(e, 'se')} />
            <div className="fp-resize-handle fp-resize-sw" onMouseDown={(e) => handleResizeStart(e, 'sw')} />
          </>
        )}
      </div>
    </>
  )
}
