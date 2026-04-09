import { useState, useMemo } from 'react'
import Artifact from './Artifact'
import { extractArtifacts, BOOKMARK_COLORS } from '../lib/store'

export default function Message({ role, content, streaming, thinking, error, userInitial, userName, avatarSize, bookmark, onBookmark, onCopy, onRegenerate, onEdit, onRetry, onOpenFloat }) {
  const [copied, setCopied] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const isUser = role === 'user'
  // Memoizza per evitare re-estrazione ad ogni render (causa reload iframe)
  const artifacts = useMemo(() => !isUser ? extractArtifacts(content || '') : [], [isUser, content])

  function copyText() {
    navigator.clipboard.writeText(content).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  // Pulisce il contenuto durante lo streaming per una visualizzazione più leggibile
  function cleanContentForStreaming(text) {
    if (!text) return ''
    // Rimuovi code blocks incompleti (quelli senza ```)
    // Conta le occorrenze di ```
    const matches = text.match(/```/g) || []
    if (matches.length % 2 !== 0) {
      // C'è un code block non chiuso - mostra solo il testo prima
      const lastOpen = text.lastIndexOf('```')
      const textBefore = text.slice(0, lastOpen).trim()
      return textBefore + '\n\n⏳ *Generazione codice in corso...*'
    }
    return text
  }

  function renderContent() {
    // Durante streaming: mostra versione pulita senza code blocks parziali
    const displayContent = streaming ? cleanContentForStreaming(content) : content

    if (artifacts.length === 0) {
      return <div className="msg-content" dangerouslySetInnerHTML={{ __html: md(displayContent) }} />
    }

    const parts = []
    let last = 0
    for (const a of artifacts) {
      if (a.offset > last) parts.push({ kind: 'text', content: content.slice(last, a.offset) })
      parts.push({ kind: 'artifact', ...a })
      last = a.offset + a.length
    }
    if (last < content.length) parts.push({ kind: 'text', content: content.slice(last) })

    return (
      <div className="msg-content">
        {parts.map((p, i) =>
          p.kind === 'artifact'
            ? <Artifact key={p.id} code={p.code} id={p.id} onOpenFloat={onOpenFloat} />
            : <div key={i} dangerouslySetInnerHTML={{ __html: md(p.content) }} />
        )}
      </div>
    )
  }

  const now = new Date()
  const timeStr = now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

  const displayInitial = isUser ? (userInitial || 'U') : 'A'
  const displayName = isUser ? (userName || 'Tu') : 'URA'
  const largeAvatar = avatarSize === 'large'

  const bmColor = bookmark ? BOOKMARK_COLORS[bookmark.color] : null

  return (
    <div className={`msg ${isUser ? 'msg-user' : 'msg-ai'} ${streaming ? 'streaming' : ''} ${largeAvatar ? 'avatar-large' : ''}`}>
      <div className="msg-avatar">{displayInitial}</div>
      <div className="msg-body">
        <div className="msg-head">
          <span className="msg-role">{displayName}</span>
        </div>

        {thinking && (
          <div className="thinking-indicator">
            <div className="thinking-dots"><span/><span/><span/></div>
            <span>Ragionamento in corso...</span>
          </div>
        )}

        {error ? (
          <div className="msg-error">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span>{error}</span>
            {onRetry && <button className="retry-btn" onClick={onRetry}>Riprova</button>}
          </div>
        ) : renderContent()}

        {!streaming && content && (
          <div className="msg-actions">
            <button className={`msg-act ${copied ? 'copied' : ''}`} onClick={copyText}>
              {copied ? (
                <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copiato</>
              ) : (
                <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copia</>
              )}
            </button>
            {!isUser && onRegenerate && (
              <button className="msg-act" onClick={onRegenerate}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg> Rigenera
              </button>
            )}
            {isUser && onEdit && (
              <button className="msg-act" onClick={onEdit}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg> Modifica
              </button>
            )}
            {onBookmark && (
              <div className="bookmark-wrapper">
                <button
                  className={`msg-act bookmark-btn ${bookmark ? 'active' : ''}`}
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  style={bookmark ? { color: bmColor?.dot } : undefined}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill={bookmark ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                  {bookmark ? '' : ' Segna'}
                </button>
                {showColorPicker && (
                  <div className="color-picker">
                    {Object.entries(BOOKMARK_COLORS).map(([name, colors]) => (
                      <button
                        key={name}
                        className={`color-dot ${bookmark?.color === name ? 'active' : ''}`}
                        style={{ background: colors.dot }}
                        onClick={() => {
                          onBookmark(name)
                          setShowColorPicker(false)
                        }}
                        title={name}
                      />
                    ))}
                    {bookmark && (
                      <button
                        className="color-remove"
                        onClick={() => {
                          onBookmark(null) // Remove
                          setShowColorPicker(false)
                        }}
                        title="Rimuovi"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* Markdown minimale */
function md(text) {
  if (!text) return ''
  let h = esc(text)
  h = h.replace(/```(\w*)\n([\s\S]*?)```/g, (_, l, c) => `<pre><code>${c.trim()}</code></pre>`)
  h = h.replace(/`([^`]+)`/g, '<code>$1</code>')
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  h = h.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
  h = h.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  h = h.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  h = h.replace(/^# (.+)$/gm, '<h1>$1</h1>')
  h = h.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
  h = h.replace(/^[-*] (.+)$/gm, '<li>$1</li>')
  h = h.replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
  h = h.replace(/<\/ul>\s*<ul>/g, '')
  h = h.replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
  h = h.replace(/^---$/gm, '<hr>')
  h = h.replace(/\n\n/g, '</p><p>')
  h = '<p>' + h + '</p>'
  h = h.replace(/<p>\s*<\/p>/g, '')
  // Clean block elements inside <p>
  ;['h[1-3]','pre','ul','ol','blockquote','hr'].forEach(tag => {
    h = h.replace(new RegExp(`<p>\\s*(<${tag}[> ])`, 'g'), '$1')
    h = h.replace(new RegExp(`(</${tag}>)\\s*</p>`, 'g'), '$1')
    if (tag === 'hr') h = h.replace(/<p>\s*(<hr>)\s*<\/p>/g, '$1')
  })
  return h
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
