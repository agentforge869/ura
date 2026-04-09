import { useRef, useState, useEffect } from 'react'

/**
 * Artifact inline - la preview nella chat
 * La finestra fluttuante è gestita da App.jsx
 */
export default function Artifact({ code, id, onOpenFloat }) {
  const iframeRef = useRef(null)
  const loadedCodeRef = useRef(null) // Traccia cosa è già caricato
  const [view, setView] = useState('preview')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!iframeRef.current || view !== 'preview') return
    // Salta se lo stesso codice è già caricato (previene re-render inutili)
    if (loadedCodeRef.current === code) return

    // Delay per permettere al container di stabilizzarsi prima del render
    const timer = setTimeout(() => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return
      doc.open()
      doc.write(code)
      doc.close()
      loadedCodeRef.current = code // Marca come caricato
    }, 50)
    return () => clearTimeout(timer)
  }, [code, view])

  function copy() {
    navigator.clipboard.writeText(code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  function download() {
    const blob = new Blob([code], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ura-${id}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="artifact">
      <div className="artifact-bar">
        <span className="artifact-bar-label">
          <span className="dot" />
          {view === 'preview' ? 'Anteprima interattiva' : 'Codice sorgente'}
        </span>
        <div className="art-actions">
          <button className={`art-btn ${view === 'preview' ? 'active' : ''}`} onClick={() => setView('preview')}>Anteprima</button>
          <button className={`art-btn ${view === 'code' ? 'active' : ''}`} onClick={() => setView('code')}>Codice</button>
          <button className="art-btn" onClick={copy}>{copied ? '✓ Copiato' : 'Copia'}</button>
          <button className="art-btn" onClick={download}>Scarica</button>
          <button className="art-btn" onClick={() => onOpenFloat?.({ code, id })} title="Apri finestra">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          </button>
        </div>
      </div>

      {view === 'code' ? (
        <div className="artifact-code">{code}</div>
      ) : (
        <iframe
          ref={iframeRef}
          className="artifact-frame"
          sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
          title={`artifact-${id}`}
        />
      )}
    </div>
  )
}
