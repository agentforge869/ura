import { useRef, useEffect } from 'react'

export default function ChatInput({ value, onChange, onSend, onStop, streaming, model }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current) return
    ref.current.style.height = '20px'
    ref.current.style.height = Math.min(ref.current.scrollHeight, 180) + 'px'
  }, [value])

  // Focus on mount
  useEffect(() => { ref.current?.focus() }, [])

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (streaming) return
      if (value.trim()) onSend()
    }
  }

  return (
    <div className="input-area">
      <div className="input-wrap">
        <div className="input-box">
          <textarea
            ref={ref}
            value={value}
            onChange={e => onChange(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Descrivi cosa vuoi creare..."
            rows={1}
            disabled={false}
          />
          {streaming ? (
            <button className="stop-btn" onClick={onStop} title="Ferma generazione">
              <div className="stop-icon" />
            </button>
          ) : (
            <button className="send-btn" onClick={onSend} disabled={!value.trim()} aria-label="Invia">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4z"/>
              </svg>
            </button>
          )}
        </div>
        <div className="input-hint">
          <span>Enter invia &middot; Shift+Enter a capo</span>
          <span style={{ textTransform: 'capitalize' }}>{model || 'haiku'}</span>
        </div>
      </div>
    </div>
  )
}
