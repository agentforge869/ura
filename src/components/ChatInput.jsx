import { useRef, useEffect, useState } from 'react'

export default function ChatInput({ value, onChange, onSend, onStop, streaming, model, onFileSelect, files, onRemoveFile, uiMode }) {
  const ref = useRef(null)
  const fileRef = useRef(null)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const [isRecording, setIsRecording] = useState(false)
  const [recognition, setRecognition] = useState(null)

  // Keep refs in sync
  valueRef.current = value
  onChangeRef.current = onChange

  useEffect(() => {
    if (!ref.current) return
    ref.current.style.height = '20px'
    ref.current.style.height = Math.min(ref.current.scrollHeight, 180) + 'px'
  }, [value])

  // Focus on mount
  useEffect(() => { ref.current?.focus() }, [])

  // Initialize speech recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      const rec = new SpeechRecognition()
      rec.continuous = false
      rec.interimResults = true
      rec.lang = 'it-IT'

      rec.onresult = (e) => {
        const transcript = Array.from(e.results)
          .map(r => r[0].transcript)
          .join('')
        onChangeRef.current(valueRef.current + transcript)
      }

      rec.onend = () => setIsRecording(false)
      rec.onerror = () => setIsRecording(false)

      setRecognition(rec)
      return () => { try { rec.stop() } catch {} }
    }
  }, [])

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (streaming) return
      if (value.trim() || files?.length > 0) onSend()
    }
  }

  function handleFileChange(e) {
    const selectedFiles = Array.from(e.target.files || [])
    if (selectedFiles.length > 0 && onFileSelect) {
      onFileSelect(selectedFiles)
    }
    e.target.value = '' // Reset per permettere stesso file
  }

  function toggleVoice() {
    if (!recognition) return
    if (isRecording) {
      recognition.stop()
      setIsRecording(false)
    } else {
      recognition.start()
      setIsRecording(true)
    }
  }

  const hasContent = value.trim() || files?.length > 0

  return (
    <div className="input-area">
      {/* File preview */}
      {files && files.length > 0 && (
        <div className="file-preview-bar">
          {files.map((f, i) => (
            <div key={i} className="file-preview-item">
              {f.type.startsWith('image/') ? (
                <img src={f.preview} alt={f.name} className="file-thumb" />
              ) : (
                <div className="file-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                </div>
              )}
              <span className="file-name">{f.name}</span>
              <button className="file-remove" onClick={() => onRemoveFile?.(i)} title="Rimuovi">×</button>
            </div>
          ))}
        </div>
      )}

      <div className="input-wrap">
        <div className="input-box">
          {/* File upload button */}
          <button
            className="input-action-btn"
            onClick={() => fileRef.current?.click()}
            title="Allega file (immagini)"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
            </svg>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            multiple
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          <textarea
            ref={ref}
            value={value}
            onChange={e => onChange(e.target.value)}
            onKeyDown={handleKey}
            placeholder={uiMode === 'simple' ? 'Chiedi qualcosa a Ura...' : 'Descrivi cosa vuoi creare...'}
            rows={1}
            disabled={false}
          />

          {/* Voice input button */}
          {recognition && (
            <button
              className={`input-action-btn voice-btn ${isRecording ? 'recording' : ''}`}
              onClick={toggleVoice}
              title={isRecording ? 'Ferma registrazione' : 'Input vocale'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            </button>
          )}

          {streaming ? (
            <button className="stop-btn" onClick={onStop} title="Ferma generazione">
              <div className="stop-icon" />
            </button>
          ) : (
            <button className="send-btn" onClick={onSend} disabled={!hasContent} aria-label="Invia">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4z"/>
              </svg>
            </button>
          )}
        </div>
        <div className="input-hint">
          <span>{uiMode === 'simple' ? 'Enter per inviare' : 'Enter invia · Shift+Enter a capo · Trascina immagini'}</span>
          {uiMode !== 'simple' && <span style={{ textTransform: 'capitalize' }}>{model || 'haiku'}</span>}
        </div>
      </div>
    </div>
  )
}
