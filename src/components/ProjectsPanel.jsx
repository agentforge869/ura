/**
 * URA Projects Panel v3 — Sistema progetti con esplorazione chat
 * - Lista progetti
 * - Vista dettaglio progetto con chat collegate
 * - Modal centrale per creazione/modifica
 */

import { useState, useMemo, useRef, useEffect } from 'react'

// Emoji comuni per progetti
const PROJECT_ICONS = [
  '📁', '💼', '🚀', '💡', '🎯', '⚡', '🔥', '✨',
  '🎨', '💻', '🌐', '📊', '📱', '🛠️', '🎮', '📝',
  '🤖', '🧠', '📚', '🎬', '🏠', '💰', '🔬', '🎵'
]

// Colori progetto
const PROJECT_COLORS = [
  '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a855f7',
  '#ec4899', '#06b6d4', '#f97316', '#8b5cf6', '#14b8a6'
]

// Modelli disponibili
const MODELS = [
  { id: 'haiku', name: 'Haiku', desc: 'Veloce' },
  { id: 'haiku-3', name: 'Haiku 3', desc: 'Ultra veloce' },
  { id: 'sonnet', name: 'Sonnet', desc: 'Bilanciato' },
  { id: 'opus', name: 'Opus', desc: 'Massima qualità' },
  { id: 'opus-4.5', name: 'Opus 4.5', desc: 'Potente stabile' },
]

export default function ProjectsPanel({
  open,
  onClose,
  triggerRef,
  projects = [],
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onDuplicateProject,
  onLoadProject,
  onDeactivateProject,
  onSelectChat,
  onUnlinkChat,
  conversations = [],
  activeConversationId,
  currentProject
}) {
  // Views: 'list' | 'detail'
  const [view, setView] = useState('list')
  const [selectedProject, setSelectedProject] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [closing, setClosing] = useState(false)
  const [suckTarget, setSuckTarget] = useState(null)

  // Calcola posizione trigger per suck-in
  useEffect(() => {
    if (triggerRef?.current && open) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
  }, [triggerRef, open])

  // Chiusura con animazione suck-in
  function handleClose() {
    // Aggiorna posizione trigger prima di chiudere
    if (triggerRef?.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setSuckTarget({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      })
    }
    setClosing(true)
    setTimeout(() => {
      setClosing(false)
      onClose()
    }, 350)
  }

  // Reset quando si chiude
  useEffect(() => {
    if (!open) {
      setView('list')
      setSelectedProject(null)
      setShowForm(false)
      setEditingProject(null)
      setSearchQuery('')
      setClosing(false)
    }
  }, [open])

  // Filtra progetti
  const filteredProjects = useMemo(() => {
    if (!projects) return []
    if (!searchQuery.trim()) return projects
    const q = searchQuery.toLowerCase()
    return projects.filter(p =>
      p.name?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q)
    )
  }, [projects, searchQuery])

  // Chat collegate al progetto selezionato
  const linkedChats = useMemo(() => {
    if (!selectedProject) return []
    return conversations.filter(c => c.projectId === selectedProject.id)
      .sort((a, b) => (b.updated || b.created) - (a.updated || a.created))
  }, [selectedProject, conversations])

  // Helpers
  function getLinkedChatsCount(projectId) {
    return conversations.filter(c => c.projectId === projectId).length
  }

  function formatDate(timestamp) {
    if (!timestamp) return ''
    const d = new Date(timestamp)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return 'Ora'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m fa`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h fa`
    if (diff < 172800000) return 'Ieri'
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
  }

  function getMessagePreview(chat) {
    if (!chat.messages || chat.messages.length === 0) return 'Nessun messaggio'
    const lastMsg = chat.messages[chat.messages.length - 1]
    const text = lastMsg.content?.replace(/```[\s\S]*?```/g, '[codice]').trim() || ''
    return text.length > 60 ? text.slice(0, 60) + '...' : text
  }

  // Actions
  function handleNewProject() {
    setEditingProject(null)
    setShowForm(true)
  }

  function handleEditProject(project) {
    setEditingProject(project)
    setShowForm(true)
  }

  function handleDeleteProject(project) {
    if (confirm(`Eliminare il progetto "${project.name}"?`)) {
      onDeleteProject?.(project.id)
      if (selectedProject?.id === project.id) {
        setView('list')
        setSelectedProject(null)
      }
    }
  }

  function handleDuplicateProject(project) {
    onDuplicateProject?.(project)
  }

  function handleSaveProject(projectData) {
    if (editingProject?.id) {
      onUpdateProject?.({ ...editingProject, ...projectData, updated: Date.now() })
    } else {
      const newProject = {
        ...projectData,
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        created: Date.now(),
        updated: Date.now()
      }
      onCreateProject?.(newProject)
    }
    setShowForm(false)
    setEditingProject(null)
  }

  function handleOpenProject(project) {
    setSelectedProject(project)
    setView('detail')
  }

  function handleActivateProject(project) {
    if (currentProject?.id === project.id) {
      // Disattiva
      onDeactivateProject?.()
    } else {
      // Attiva
      onLoadProject?.(project)
    }
  }

  function handleOpenChat(chat) {
    onSelectChat?.(chat.id)
    handleClose()
  }

  function handleUnlinkChat(chatId) {
    onUnlinkChat?.(chatId)
  }

  if (!open) return null

  const suckStyle = closing && suckTarget ? {
    '--suck-x': `${suckTarget.x}px`,
    '--suck-y': `${suckTarget.y}px`,
  } : {}

  return (
    <>
      {/* Overlay */}
      <div className={`projects-overlay ${closing ? 'closing' : ''}`} onClick={handleClose} />

      {/* Panel */}
      <div className={`projects-panel ${closing ? 'closing' : ''}`} style={suckStyle}>
        {/* Header */}
        <div className="projects-header">
          <div className="projects-header-left">
            {view === 'detail' && (
              <button className="projects-back" onClick={() => { setView('list'); setSelectedProject(null) }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
            )}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
            <h2>{view === 'detail' ? selectedProject?.name : 'Progetti'}</h2>
          </div>
          <button className="projects-close" onClick={handleClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {view === 'list' ? (
          /* ═══ LISTA PROGETTI ═══ */
          <>
            {/* Toolbar */}
            <div className="projects-toolbar">
              <div className="projects-search">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="M21 21l-4.35-4.35"/>
                </svg>
                <input
                  type="text"
                  placeholder="Cerca progetti..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <button className="projects-new-btn" onClick={handleNewProject}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                Nuovo
              </button>
            </div>

            {/* Current Project */}
            {currentProject && (
              <div className="projects-current">
                <span className="projects-current-label">Progetto attivo:</span>
                <span
                  className="projects-current-badge"
                  style={{ '--project-color': currentProject.color || PROJECT_COLORS[0] }}
                >
                  <span className="project-icon">{currentProject.icon || '📁'}</span>
                  {currentProject.name}
                </span>
              </div>
            )}

            {/* Projects List */}
            <div className="projects-list">
              {filteredProjects.length === 0 ? (
                <div className="projects-empty">
                  {searchQuery ? (
                    <>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="11" cy="11" r="8"/>
                        <path d="M21 21l-4.35-4.35"/>
                      </svg>
                      <p>Nessun progetto trovato</p>
                    </>
                  ) : (
                    <>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                      </svg>
                      <p>Nessun progetto</p>
                      <span>Crea un progetto per organizzare le tue chat</span>
                      <button className="projects-empty-btn" onClick={handleNewProject}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 5v14M5 12h14"/>
                        </svg>
                        Crea il primo progetto
                      </button>
                    </>
                  )}
                </div>
              ) : (
                filteredProjects.map((project, index) => (
                  <div
                    key={project.id}
                    className={`project-card ${currentProject?.id === project.id ? 'active' : ''}`}
                    onClick={() => handleOpenProject(project)}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div
                      className="project-color-bar"
                      style={{ background: project.color || PROJECT_COLORS[0] }}
                    />
                    <div className="project-content">
                      <div className="project-top">
                        <span className="project-icon">{project.icon || '📁'}</span>
                        <h3 className="project-name">{project.name}</h3>
                        {currentProject?.id === project.id && (
                          <span className="project-active-badge">Attivo</span>
                        )}
                      </div>
                      {project.description && (
                        <p className="project-desc">{project.description}</p>
                      )}
                      <div className="project-meta">
                        <span className="project-meta-item">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                          </svg>
                          {getLinkedChatsCount(project.id)} chat
                        </span>
                        <span className="project-meta-item">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                            <line x1="3" y1="10" x2="21" y2="10"/>
                          </svg>
                          {formatDate(project.updated || project.created)}
                        </span>
                        <span className="project-meta-item project-model">
                          {project.model || 'haiku'}
                        </span>
                      </div>
                    </div>
                    <div className="project-chevron">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          /* ═══ DETTAGLIO PROGETTO ═══ */
          <>
            {/* Project Info Header */}
            <div className="project-detail-header" style={{ '--project-color': selectedProject?.color || PROJECT_COLORS[0] }}>
              <div className="project-detail-icon">{selectedProject?.icon || '📁'}</div>
              <div className="project-detail-info">
                <h3>{selectedProject?.name}</h3>
                {selectedProject?.description && <p>{selectedProject.description}</p>}
                <div className="project-detail-meta">
                  <span>{selectedProject?.model || 'haiku'}</span>
                  {selectedProject?.thinking && <span>+thinking</span>}
                  {selectedProject?.webSearch && <span>+web</span>}
                </div>
              </div>
              <div className="project-detail-actions">
                <button
                  className={`project-detail-btn ${currentProject?.id === selectedProject?.id ? 'deactivate' : ''}`}
                  onClick={() => handleActivateProject(selectedProject)}
                >
                  {currentProject?.id === selectedProject?.id ? 'Disattiva' : 'Attiva'}
                </button>
                <button className="project-detail-btn-icon" onClick={() => handleEditProject(selectedProject)} title="Modifica">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button className="project-detail-btn-icon" onClick={() => handleDuplicateProject(selectedProject)} title="Duplica">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                </button>
                <button className="project-detail-btn-icon danger" onClick={() => handleDeleteProject(selectedProject)} title="Elimina">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Linked Chats */}
            <div className="project-chats-header">
              <h4>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                Chat collegate ({linkedChats.length})
              </h4>
            </div>

            <div className="project-chats-list">
              {linkedChats.length === 0 ? (
                <div className="project-chats-empty">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                  <p>Nessuna chat collegata</p>
                  <span>Attiva questo progetto e inizia una nuova conversazione</span>
                </div>
              ) : (
                linkedChats.map((chat, index) => (
                  <div
                    key={chat.id}
                    className={`project-chat-item ${chat.id === activeConversationId ? 'active' : ''}`}
                    onClick={() => handleOpenChat(chat)}
                    style={{ animationDelay: `${index * 30}ms` }}
                  >
                    <div className="project-chat-content">
                      <div className="project-chat-title">{chat.title}</div>
                      <div className="project-chat-preview">{getMessagePreview(chat)}</div>
                      <div className="project-chat-meta">
                        <span>{chat.messages?.length || 0} messaggi</span>
                        <span>{formatDate(chat.updated || chat.created)}</span>
                      </div>
                    </div>
                    <div className="project-chat-actions" onClick={e => e.stopPropagation()}>
                      <button
                        className="project-chat-unlink"
                        onClick={() => handleUnlinkChat(chat.id)}
                        title="Scollega dal progetto"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 6L6 18M6 6l12 12"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* ═══ MODAL CENTRALE - Crea/Modifica Progetto ═══ */}
      {showForm && (
        <ProjectFormModal
          project={editingProject}
          onSave={handleSaveProject}
          onCancel={() => { setShowForm(false); setEditingProject(null) }}
          icons={PROJECT_ICONS}
          colors={PROJECT_COLORS}
          models={MODELS}
        />
      )}
    </>
  )
}

/* ═══════════════════════════════════════════
   MODAL FORM CENTRALE
   ═══════════════════════════════════════════ */
function ProjectFormModal({ project, onSave, onCancel, icons, colors, models }) {
  const isNew = !project?.id
  const nameRef = useRef(null)

  const [form, setForm] = useState({
    name: project?.name || '',
    description: project?.description || '',
    icon: project?.icon || '📁',
    color: project?.color || colors[0],
    systemPrompt: project?.systemPrompt || '',
    model: project?.model || 'haiku',
    thinking: project?.thinking || false,
    thinkingBudget: project?.thinkingBudget || 10000,
    webSearch: project?.webSearch || false
  })

  const [showIconPicker, setShowIconPicker] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)

  // Focus name
  useEffect(() => {
    setTimeout(() => nameRef.current?.focus(), 100)
  }, [])

  // Close pickers on outside click
  useEffect(() => {
    function handleClick(e) {
      if (!e.target.closest('.project-form-icon-wrapper')) setShowIconPicker(false)
      if (!e.target.closest('.project-form-color-wrapper')) setShowColorPicker(false)
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    onSave(form)
  }

  function updateForm(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  return (
    <div className="project-modal-overlay" onClick={onCancel}>
      <div className="project-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="project-modal-header">
          <h3>{isNew ? 'Nuovo progetto' : 'Modifica progetto'}</h3>
          <button className="project-modal-close" onClick={onCancel}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Form */}
        <form className="project-modal-body" onSubmit={handleSubmit}>
          {/* Icon + Color + Name */}
          <div className="project-form-top-row">
            {/* Icon */}
            <div className="project-form-icon-wrapper">
              <button
                type="button"
                className="project-form-icon-btn"
                style={{ background: form.color + '20', borderColor: form.color }}
                onClick={() => setShowIconPicker(!showIconPicker)}
              >
                {form.icon}
              </button>
              {showIconPicker && (
                <div className="project-picker project-icon-picker">
                  {icons.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      className={`picker-item ${form.icon === icon ? 'active' : ''}`}
                      onClick={() => { updateForm('icon', icon); setShowIconPicker(false) }}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Color */}
            <div className="project-form-color-wrapper">
              <button
                type="button"
                className="project-form-color-btn"
                style={{ background: form.color }}
                onClick={() => setShowColorPicker(!showColorPicker)}
              />
              {showColorPicker && (
                <div className="project-picker project-color-picker">
                  {colors.map(color => (
                    <button
                      key={color}
                      type="button"
                      className={`picker-item color-item ${form.color === color ? 'active' : ''}`}
                      style={{ background: color }}
                      onClick={() => { updateForm('color', color); setShowColorPicker(false) }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Name */}
            <input
              ref={nameRef}
              type="text"
              className="project-form-name"
              placeholder="Nome progetto"
              value={form.name}
              onChange={e => updateForm('name', e.target.value)}
              required
            />
          </div>

          {/* Description */}
          <div className="project-form-group">
            <label>Descrizione</label>
            <textarea
              placeholder="Breve descrizione del progetto..."
              value={form.description}
              onChange={e => updateForm('description', e.target.value)}
              rows={2}
            />
          </div>

          {/* System Prompt */}
          <div className="project-form-group">
            <label>System Prompt</label>
            <textarea
              placeholder="Istruzioni personalizzate per questo progetto..."
              value={form.systemPrompt}
              onChange={e => updateForm('systemPrompt', e.target.value)}
              rows={4}
              className="mono"
            />
          </div>

          {/* Model + Toggles */}
          <div className="project-form-settings">
            <div className="project-form-group">
              <label>Modello</label>
              <select
                value={form.model}
                onChange={e => updateForm('model', e.target.value)}
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.desc})</option>
                ))}
              </select>
            </div>

            <div className="project-form-toggles">
              <label className="project-form-toggle">
                <input
                  type="checkbox"
                  checked={form.thinking}
                  onChange={e => updateForm('thinking', e.target.checked)}
                />
                <span className="toggle-label">Thinking</span>
              </label>
              <label className="project-form-toggle">
                <input
                  type="checkbox"
                  checked={form.webSearch}
                  onChange={e => updateForm('webSearch', e.target.checked)}
                />
                <span className="toggle-label">Web</span>
              </label>
            </div>
          </div>

          {/* Thinking Budget */}
          {form.thinking && (
            <div className="project-form-group">
              <label>Thinking Budget: {(form.thinkingBudget / 1000).toFixed(0)}K tokens</label>
              <input
                type="range"
                min="4000"
                max="128000"
                step="1000"
                value={form.thinkingBudget}
                onChange={e => updateForm('thinkingBudget', parseInt(e.target.value))}
              />
            </div>
          )}

          {/* Preview */}
          <div className="project-form-preview">
            <span className="preview-label">Anteprima</span>
            <div className="preview-card" style={{ '--project-color': form.color }}>
              <span className="project-icon">{form.icon}</span>
              <span className="preview-name">{form.name || 'Nome progetto'}</span>
              <span className="preview-model">{form.model}</span>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="project-modal-footer">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Annulla
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={!form.name.trim()}
            onClick={handleSubmit}
          >
            {isNew ? 'Crea progetto' : 'Salva modifiche'}
          </button>
        </div>
      </div>
    </div>
  )
}
