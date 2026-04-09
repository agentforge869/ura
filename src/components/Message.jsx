import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import Artifact from './Artifact'
import { extractArtifacts, BOOKMARK_COLORS } from '../lib/store'

export default function Message({ role, content, streaming, thinking, thinkingContent, error, userInitial, userName, avatarSize, bookmark, onBookmark, onCopy, onRegenerate, onEdit, onDelete, onRetry, onOpenFloat, timestamp, followups, onFollowup }) {
  const [copied, setCopied] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [thinkingExpanded, setThinkingExpanded] = useState(false)
  const msgRef = useRef(null)
  const isUser = role === 'user'
  const artifacts = useMemo(() => !isUser ? extractArtifacts(content || '') : [], [isUser, content])

  // Delegated click handler for code copy buttons (avoids inline onclick XSS)
  useEffect(() => {
    const el = msgRef.current
    if (!el) return
    function handleClick(e) {
      const btn = e.target.closest('[data-copy-target]')
      if (!btn) return
      const targetId = btn.getAttribute('data-copy-target')
      const codeEl = el.querySelector(`#${targetId}`)
      if (codeEl) {
        navigator.clipboard.writeText(codeEl.textContent).then(() => {
          btn.textContent = 'Copiato!'
          setTimeout(() => { btn.textContent = 'Copia' }, 1500)
        }).catch(() => {})
      }
    }
    el.addEventListener('click', handleClick)
    return () => el.removeEventListener('click', handleClick)
  }, [content])

  function copyText() {
    navigator.clipboard.writeText(content).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const copyCode = useCallback((code) => {
    navigator.clipboard.writeText(code).catch(() => {})
  }, [])

  function cleanContentForStreaming(text) {
    if (!text) return ''
    const matches = text.match(/```/g) || []
    if (matches.length % 2 !== 0) {
      const lastOpen = text.lastIndexOf('```')
      const textBefore = text.slice(0, lastOpen).trim()
      return textBefore + '\n\n_Generazione codice in corso..._'
    }
    return text
  }

  function renderContent() {
    const displayContent = streaming ? cleanContentForStreaming(content) : content

    if (artifacts.length === 0) {
      return <div className="msg-content" dangerouslySetInnerHTML={{ __html: md(displayContent, copyCode) }} />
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
            : <div key={i} dangerouslySetInnerHTML={{ __html: md(p.content, copyCode) }} />
        )}
      </div>
    )
  }

  const timeStr = timestamp
    ? new Date(timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    : ''

  const displayInitial = isUser ? (userInitial || 'U') : 'U'
  const displayName = isUser ? (userName || 'Tu') : 'Ura'
  const largeAvatar = avatarSize === 'large'

  const bmColor = bookmark ? BOOKMARK_COLORS[bookmark.color] : null

  return (
    <div ref={msgRef} className={`msg ${isUser ? 'msg-user' : 'msg-ai'} ${streaming ? 'streaming' : ''} ${largeAvatar ? 'avatar-large' : ''}`}>
      <div className={`msg-avatar ${isUser ? '' : 'msg-avatar-ai'}`}>
        {isUser ? displayInitial : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
          </svg>
        )}
      </div>
      <div className="msg-body">
        <div className="msg-head">
          <span className="msg-role">{displayName}</span>
          {timeStr && <span className="msg-time">{timeStr}</span>}
        </div>

        {/* Thinking indicator — espandibile con contenuto reale */}
        {(thinking || thinkingContent) && (
          <div className={`thinking-block ${thinkingExpanded ? 'expanded' : ''}`}>
            <button
              className="thinking-toggle"
              onClick={() => thinkingContent && setThinkingExpanded(!thinkingExpanded)}
            >
              <div className={`thinking-icon ${thinking && !thinkingContent ? 'animating' : 'done'}`}>
                {thinking && !thinkingContent ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="thinking-spinner">
                    <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="32"/>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                  </svg>
                )}
              </div>
              <span className="thinking-label">
                {thinking && !thinkingContent ? 'Ragionamento in corso...' : 'Ragionamento completato'}
              </span>
              {thinkingContent && (
                <svg className={`thinking-chevron ${thinkingExpanded ? 'open' : ''}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              )}
            </button>
            {thinkingExpanded && thinkingContent && (
              <div className="thinking-content">
                <div dangerouslySetInnerHTML={{ __html: md(thinkingContent) }} />
              </div>
            )}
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
            <button className={`msg-act ${copied ? 'copied' : ''}`} onClick={copyText} title="Copia testo">
              {copied ? (
                <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>Copiato</span></>
              ) : (
                <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copia</span></>
              )}
            </button>
            {!isUser && onRegenerate && (
              <button className="msg-act" onClick={onRegenerate} title="Rigenera risposta">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>Rigenera</span>
              </button>
            )}
            {isUser && onEdit && (
              <button className="msg-act" onClick={onEdit} title="Modifica messaggio">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg><span>Modifica</span>
              </button>
            )}
            {onDelete && (
              <button className="msg-act msg-act-delete" onClick={onDelete} title="Elimina messaggio">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg><span>Elimina</span>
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
                  {bookmark ? '' : <span>Segna</span>}
                </button>
                {showColorPicker && (
                  <div className="color-picker" onClick={e => e.stopPropagation()}>
                    {Object.entries(BOOKMARK_COLORS).map(([name, colors]) => (
                      <button
                        key={name}
                        className={`color-dot ${bookmark?.color === name ? 'active' : ''}`}
                        style={{ background: colors.dot }}
                        onClick={(e) => {
                          e.stopPropagation()
                          onBookmark(name)
                          setShowColorPicker(false)
                        }}
                        title={name}
                      />
                    ))}
                    {bookmark && (
                      <button
                        className="color-remove"
                        onClick={(e) => {
                          e.stopPropagation()
                          onBookmark(null)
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

        {/* Follow-up suggestions */}
        {!isUser && !streaming && followups && followups.length > 0 && onFollowup && (
          <div className="followup-suggestions">
            {followups.map((f, i) => (
              <button key={i} className="followup-btn" onClick={() => onFollowup(f)}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
                {f}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Markdown renderer migliorato ─── */
let _copyCodeFn = null

function md(text, copyCodeFn) {
  if (!text) return ''
  if (copyCodeFn) _copyCodeFn = copyCodeFn

  let h = esc(text)

  // Code blocks con lingua e bottone copia
  h = h.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const trimmed = code.trim()
    const langLabel = lang || 'code'
    const codeId = 'cb-' + Math.random().toString(36).slice(2, 8)
    return `<div class="code-block" data-lang="${langLabel}">` +
      `<div class="code-header"><span class="code-lang">${langLabel}</span>` +
      `<button class="code-copy-btn" data-copy-target="${codeId}">Copia</button></div>` +
      `<pre><code id="${codeId}" class="lang-${langLabel}">${trimmed}</code></pre></div>`
  })

  // Inline code
  h = h.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')

  // Bold & italic
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  h = h.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')

  // Headings
  h = h.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  h = h.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  h = h.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  // Blockquotes (multi-line)
  h = h.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
  h = h.replace(/<\/blockquote>\n<blockquote>/g, '\n')

  // Tables
  h = h.replace(/^(\|.+\|)\n(\|[-:|  ]+\|)\n((?:\|.+\|\n?)+)/gm, (_, header, sep, body) => {
    const headers = header.split('|').filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join('')
    const rows = body.trim().split('\n').map(row => {
      const cells = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('')
      return `<tr>${cells}</tr>`
    }).join('')
    return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`
  })

  // Links (sanitize javascript: and data: URLs)
  h = h.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, url) => {
    const cleanUrl = url.trim().toLowerCase()
    if (cleanUrl.startsWith('javascript:') || cleanUrl.startsWith('data:') || cleanUrl.startsWith('vbscript:')) {
      return text
    }
    const safeUrl = url.replace(/"/g, '&quot;').replace(/'/g, '&#39;')
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`
  })

  // Lists
  h = h.replace(/^[-*] (.+)$/gm, '<li>$1</li>')
  h = h.replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
  h = h.replace(/<\/ul>\s*<ul>/g, '')
  h = h.replace(/^\d+\. (.+)$/gm, '<li>$1</li>')

  // HR
  h = h.replace(/^---$/gm, '<hr>')

  // Paragraphs
  h = h.replace(/\n\n/g, '</p><p>')
  h = '<p>' + h + '</p>'
  h = h.replace(/<p>\s*<\/p>/g, '')

  // Clean block elements inside <p>
  ;['h[1-3]','pre','ul','ol','blockquote','hr','div','table'].forEach(tag => {
    h = h.replace(new RegExp(`<p>\\s*(<${tag}[> ])`, 'g'), '$1')
    h = h.replace(new RegExp(`(</${tag}>)\\s*</p>`, 'g'), '$1')
    if (tag === 'hr') h = h.replace(/<p>\s*(<hr>)\s*<\/p>/g, '$1')
  })

  return h
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
