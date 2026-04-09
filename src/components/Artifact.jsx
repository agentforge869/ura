import { useRef, useState, useEffect } from 'react'

/**
 * Artifact inline - la preview nella chat
 * La finestra fluttuante è gestita da App.jsx
 */
export default function Artifact({ code, id, onOpenFloat }) {
  const iframeRef = useRef(null)
  const loadedCodeRef = useRef(null)
  const [view, setView] = useState('preview')
  const [copied, setCopied] = useState(false)
  const [deviceMode, setDeviceMode] = useState('desktop') // desktop | mobile | tablet

  useEffect(() => {
    // Reset when device mode changes (different iframe mounted)
    loadedCodeRef.current = null
  }, [deviceMode])

  useEffect(() => {
    if (!iframeRef.current || view !== 'preview') return
    if (loadedCodeRef.current === code) return

    const timer = setTimeout(() => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return
      doc.open()
      doc.write(code)
      doc.close()
      loadedCodeRef.current = code
    }, 50)
    return () => clearTimeout(timer)
  }, [code, view, deviceMode])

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

  const deviceWidths = { desktop: '100%', mobile: '375px', tablet: '768px' }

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
          {view === 'preview' && (
            <div className="art-device-toggle">
              <button
                className={`art-device-btn ${deviceMode === 'desktop' ? 'active' : ''}`}
                onClick={() => setDeviceMode('desktop')}
                title="Desktop"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                </svg>
              </button>
              <button
                className={`art-device-btn ${deviceMode === 'tablet' ? 'active' : ''}`}
                onClick={() => setDeviceMode('tablet')}
                title="Tablet"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>
                </svg>
              </button>
              <button
                className={`art-device-btn ${deviceMode === 'mobile' ? 'active' : ''}`}
                onClick={() => setDeviceMode('mobile')}
                title="Telefono"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>
                </svg>
              </button>
            </div>
          )}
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
        <div className={`artifact-device artifact-device-${deviceMode}`}>
          {deviceMode !== 'desktop' && (
            <div className="device-frame">
              <div className="device-notch" />
              <div className="device-screen">
                <iframe
                  ref={iframeRef}
                  className="artifact-frame"
                  sandbox="allow-scripts allow-forms allow-modals allow-popups"
                  title={`artifact-${id}`}
                  style={{ width: deviceWidths[deviceMode] }}
                />
              </div>
              <div className="device-home-bar" />
            </div>
          )}
          {deviceMode === 'desktop' && (
            <iframe
              ref={iframeRef}
              className="artifact-frame"
              sandbox="allow-scripts allow-forms allow-modals allow-popups"
              title={`artifact-${id}`}
            />
          )}
        </div>
      )}
    </div>
  )
}
