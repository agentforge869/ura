/**
 * WallDropZone - Zone di drop laterali per elementi trascinabili
 * Mostra un'area magnetica quando trascini elementi verso i bordi
 */

import { useState, useEffect, useCallback } from 'react'

export default function WallDropZone({ side, onDrop, children, pinnedItems = [] }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [dragPosition, setDragPosition] = useState(null)
  const [showZone, setShowZone] = useState(false)

  // Mostra la zona quando il drag inizia
  useEffect(() => {
    function handleDragStart() {
      setShowZone(true)
    }
    function handleDragEnd() {
      setShowZone(false)
      setIsDragOver(false)
      setDragPosition(null)
    }

    document.addEventListener('dragstart', handleDragStart)
    document.addEventListener('dragend', handleDragEnd)
    document.addEventListener('drop', handleDragEnd)

    return () => {
      document.removeEventListener('dragstart', handleDragStart)
      document.removeEventListener('dragend', handleDragEnd)
      document.removeEventListener('drop', handleDragEnd)
    }
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setIsDragOver(true)
    setDragPosition({ y: e.clientY })
  }, [])

  const handleDragLeave = useCallback((e) => {
    // Solo se esce veramente dalla zona
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false)
      setDragPosition(null)
    }
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragOver(false)
    setShowZone(false)

    try {
      const data = e.dataTransfer.getData('application/json')
      if (data) {
        const item = JSON.parse(data)
        onDrop?.({
          ...item,
          position: e.clientY,
          side
        })
      }
    } catch (err) {
      console.error('Drop error:', err)
    }
  }, [onDrop, side])

  return (
    <div
      className={`wall-drop-zone ${side} ${showZone ? 'visible' : ''} ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Indicatore magnetico */}
      {isDragOver && dragPosition && (
        <div
          className="wall-drop-indicator"
          style={{ top: dragPosition.y }}
        >
          <div className="wall-drop-line" />
          <span className="wall-drop-label">
            {side === 'left' ? 'Questa chat' : 'Tutte le chat'}
          </span>
        </div>
      )}

      {/* Icone elementi pinnati */}
      <div className="wall-pinned-items">
        {pinnedItems.map(item => (
          <WallPinnedItem key={item.id} item={item} />
        ))}
      </div>

      {children}
    </div>
  )
}

function WallPinnedItem({ item }) {
  const [isHovered, setIsHovered] = useState(false)

  const typeIcons = {
    bookmark: '🔖',
    note: '📝',
    preview: '🖼️',
    app: '📱',
    site: '🌐'
  }

  return (
    <div
      className={`wall-pinned-item ${isHovered ? 'hovered' : ''}`}
      style={{ '--item-color': item.color || 'var(--accent)' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={item.title}
    >
      <span className="wall-item-icon">{item.icon || typeIcons[item.type] || '📌'}</span>
      {isHovered && (
        <div className="wall-item-preview">
          <span className="wall-item-title">{item.title}</span>
          <span className="wall-item-type">{item.type}</span>
        </div>
      )}
    </div>
  )
}
